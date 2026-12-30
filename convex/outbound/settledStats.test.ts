import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { asAdmin } from "../admin/access.setup";
import { SIM_SETTING } from "../admin/clock";
import { LEAGUEPEDIA_PAGES } from "../feeds/fixtures/leaguepedia.fixture";
import { gameOnePlayer, OE_FIXTURE_GAMES, OE_FIXTURE_ROWS, OE_FIXTURE_TEXT } from "../feeds/fixtures/oe.fixture";
import { gameByOeId } from "../feeds/load";
import { rowsFingerprint, type OeRow } from "../feeds/oraclesElixir";
import schema from "../schema";
import { bytesReadBy, modules, noNetwork } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

/** Thu 14 Jan 2027, 12:00 KST: after Week 1's deadline, with Week 4 still to come, so LCK 2027 is in play. */
const T0 = Date.UTC(2027, 0, 14, 3);
const DRIVE_ID = "1hnpbrUpBMS1TZI7IovfpKeZfWJH1Aptm";
const FETCH_EVERY = LCK_2027.settings.settled.fetchEveryHours * MS_PER_HOUR;
const GAME_IDS = OE_FIXTURE_GAMES.map((g) => g.gameId);
const [GAME_1, , GAME_3] = GAME_IDS;

/** What each source answers: Drive's file or a status, and the Leaguepedia pages it holds by game id. */
interface Sources {
  drive?: { text: string; type?: string } | { status: number } | "hangs";
  pages?: string[] | "hangs";
  /** Games whose Leaguepedia page comes back as text that isn't JSON. */
  unreadable?: string[];
}

/** A source that never answers: its call ends only when the caller gives up on it. */
const hang = (signal?: AbortSignal | null) =>
  new Promise<Response>((_, reject) => {
    if (signal?.aborted) reject(signal.reason);
    signal?.addEventListener("abort", () => reject(signal.reason));
  });

const calls: string[] = [];

/** Stands in for the network: Drive, Leaguepedia, and anything else (Resend) refused. */
function serve({ drive = { text: OE_FIXTURE_TEXT }, pages = GAME_IDS, unreadable = [] }: Sources = {}) {
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    calls.push(url);
    if (url.startsWith("https://drive.usercontent.google.com/")) {
      if (drive === "hangs") return hang(init?.signal);
      if ("status" in drive) return Promise.resolve(new Response("", { status: drive.status }));
      return Promise.resolve(new Response(drive.text, { headers: { "content-type": drive.type ?? "text/csv" } }));
    }
    if (url.startsWith("https://lol.fandom.com/api.php")) {
      if (pages === "hangs") return hang(init?.signal);
      const titles = new URL(url).searchParams.get("titles")!.split("|");
      const answer = titles.map((title) => {
        const gameId = title.slice("V5 data:".length).replaceAll(" ", "_");
        if (!pages.includes(gameId)) return { title, missing: true };
        const content = unreadable.includes(gameId) ? "{not json" : JSON.stringify(LEAGUEPEDIA_PAGES[gameId]);
        return { title, revisions: [{ slots: { main: { content } } }] };
      });
      return Promise.resolve(Response.json({ query: { pages: answer } }));
    }
    return noNetwork();
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
  calls.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function season({ driveId = DRIVE_ID }: { driveId?: string | null } = {}) {
  const t = convexTest({ schema, modules, transactionLimits: true });
  await t.mutation(internal.world.season.loadSeason, {});
  if (driveId !== null) await asAdmin(t).mutation(api.feeds.settled.setOeFile, { ...LCK, file: driveId });
  return t;
}

type Test = Awaited<ReturnType<typeof season>>;

const run = (t: Test) => t.action(internal.outbound.settledStats.fetchDueSeasons, {});
const alerts = (t: Test) => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).map(({ kind, message, names }) => ({ kind, message, names })));
const games = (t: Test) => t.run((ctx) => ctx.db.query("games").collect());
const series = (t: Test) => t.run((ctx) => ctx.db.query("series").collect());
const gameStats = (t: Test) => t.run((ctx) => ctx.db.query("gameStats").collect());
const driveCalls = () => calls.filter((url) => url.includes("drive.usercontent")).length;

/** The fixture's file with one column of the rows `picked` changed. */
function fileWith(column: string, value: string, picked: (row: OeRow) => boolean): string {
  const [header, ...lines] = OE_FIXTURE_TEXT.trim().split(/\r?\n/);
  const changedCell = header!.split(",").indexOf(column);
  const changed = lines.map((line, i) => (picked(OE_FIXTURE_ROWS[i]!) ? line.split(",").map((cell, at) => (at === changedCell ? value : cell)).join(",") : line));
  return [header, ...changed].join("\n");
}
/** The year the fixture's games were played. */
const FIXTURE_YEAR = 2025;
/** The fixture's file with no game 1, so no series holds the rest; the rows `in2027` picks are filed as 2027's. */
const withoutGame1 = (in2027: (row: OeRow) => boolean) =>
  fileWith("year", String(LCK.year), in2027).split("\n").filter((line) => !line.includes(GAME_1!)).join("\n");
const CORRECTED_KILLS = 9;
const correctedFile = () => fileWith("kills", `${CORRECTED_KILLS}`, (row) => row.gameid === GAME_1 && row.playername === "Clozer");
/** Clozer's stored kills in game 1. */
const clozerKills = (t: Test) =>
  t.run(async (ctx) => {
    const game = (await gameByOeId(ctx, GAME_1!))!;
    const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    return stats.find((row) => row.participantId === gameOnePlayer("Clozer").participantId)!.kills;
  });

/** Games stored as many as a split's season holds by its end. */
const STORED_GAMES = 125;

/** A season holding `STORED_GAMES` games, each with its stats and a page of about 150 KB, as 2026's
 *  were, and the file serving them with the fixture's. */
async function withStoredGames() {
  const [header, ...lines] = OE_FIXTURE_TEXT.trim().split(/\r?\n/);
  const game1Rows = OE_FIXTURE_ROWS.filter((row) => row.gameid === GAME_1);
  const game1Lines = lines.filter((line) => line.startsWith(`${GAME_1},`));
  const storedIds = Array.from({ length: STORED_GAMES }, (_, i) => `STORED_${i}`);
  const t = await season();
  /** Seeded a few at a time, as one write is limited too. */
  const PER_WRITE = 40;
  const page = "x".repeat(150_000);
  for (let i = 0; i < storedIds.length; i += PER_WRITE) {
    await t.run(async (ctx) => {
      const team = await ctx.db.insert("teams", { name: "T1", oeId: "seeded" });
      const player = await ctx.db.insert("players", { handle: "Faker", oeId: "seeded" });
      const seededSeries = await ctx.db.insert("series", { teams: [team, team], score: [1, 0], endedAt: T0, settledStatsIn: true, waiting: [] });
      for (const oeId of storedIds.slice(i, i + PER_WRITE)) {
        const rows: OeRow[] = game1Rows.map((row) => ({ ...row, gameid: oeId }));
        const line = (id: string) => ({ team, won: true, firstTower: true, drakes: 0, barons: 0, elders: 0, raw: rows.find((row) => row.participantid === id)! });
        const game = await ctx.db.insert("games", {
          oeId, series: seededSeries, pair: oeId, gameNumber: 1, startedAt: T0, patch: "27.1", lengthSeconds: 1, complete: true,
          winner: team, blue: line("100"), red: line("200"), matchDataKey: oeId, rowsFingerprint: rowsFingerprint(rows),
        });
        await ctx.db.insert("gamePages", { game, page });
        for (const raw of rows.filter((row) => row.position !== "team")) {
          await ctx.db.insert("gameStats", { game, player, participantId: Number(raw.participantid), kills: 0, deaths: 0, assists: 0, goldLeadAt: null, firstBlood: false, biggestMultikill: 0, raw });
        }
      }
    });
  }
  const storedLines = storedIds.flatMap((id) => game1Lines.map((line) => line.replace(GAME_1!, id)));
  serve({ drive: { text: [header, ...storedLines, ...lines].join("\n") } });
  return t;
}

describe("fetching settled stats", () => {
  test("a good fetch loads the season's games from Drive and each game's Leaguepedia page, and the series settles", async () => {
    serve();
    const t = await season();
    await run(t);
    expect(calls[0]).toContain(`id=${DRIVE_ID}`);
    const stored = await games(t);
    expect(stored.map((g) => g.oeId).sort()).toEqual([...GAME_IDS].sort());
    expect(stored.every((g) => g.matchDataKey !== undefined)).toBe(true);
    expect((await series(t)).map((s) => s.settledStatsIn)).toEqual([true]);
    expect(await alerts(t)).toEqual([]);
  });

  test("a season is fetched once its hours are up, and an unchanged file rewrites nothing", async () => {
    serve();
    const t = await season();
    await run(t);
    // A reload deletes and inserts a game's stats, so they say whether it was loaded again.
    const firstLoad = (await gameStats(t)).map((row) => row._creationTime);
    vi.setSystemTime(T0 + FETCH_EVERY - MS_PER_HOUR);
    await run(t);
    expect(driveCalls()).toBe(1);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(driveCalls()).toBe(2);
    expect(calls.filter((url) => url.includes("lol.fandom.com"))).toHaveLength(1);
    expect((await gameStats(t)).map((row) => row._creationTime)).toEqual(firstLoad);
  });

  // spec/11-live-points.md, Final: "a series' kills corrected in the next day's file rescore it while
  // its week is open, and change nothing once the week is final" (Craig, 8 Dec 2026).
  test("a stat corrected in a later file loads while its week is open, and its solo kills and steals stay", async () => {
    serve();
    const t = await season();
    await run(t);
    const before = await clozerKills(t);
    expect(before).not.toBe(CORRECTED_KILLS);
    const extras = async () => (await gameStats(t)).map((row) => `${row.game} ${row.participantId} ${row.soloKills} ${row.steals}`).sort();
    const extrasBefore = await extras();
    serve({ drive: { text: correctedFile() } });
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(await clozerKills(t)).toBe(CORRECTED_KILLS);
    expect(await extras()).toEqual(extrasBefore);
    expect((await series(t)).map((s) => s.settledStatsIn)).toEqual([true]);
    expect(await alerts(t)).toEqual([]);
  });

  test("a stat corrected once its week is final changes nothing", async () => {
    serve();
    const t = await season();
    await run(t);
    const before = await clozerKills(t);
    await t.run(async (ctx) => {
      const week1 = (await ctx.db.query("gameweeks").collect()).find((gw) => gw.number === 1)!;
      await ctx.db.patch(week1._id, { deadline: Math.min(...OE_FIXTURE_GAMES.map((g) => g.startedAt)) - MS_PER_HOUR, state: "final" });
    });
    serve({ drive: { text: correctedFile() } });
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(await clozerKills(t)).toBe(before);
  });

  // spec/11-live-points.md, Final: once the gameweek is final "the week's points and ranks never move".
  test.each([
    ["into", "final", "toCome"],
    ["out of", "toCome", "final"],
  ] as const)("a date corrected %s a final week leaves the game as it was, and one alert names it", async (_, week1, week2) => {
    serve();
    const t = await season();
    await run(t);
    const before = await games(t);
    const game1Start = before.find((g) => g.oeId === GAME_1)!.startedAt;
    const setWeek = (number: number, deadline: number, state: "final" | "toCome") =>
      t.run(async (ctx) => {
        const week = (await ctx.db.query("gameweeks").collect()).find((gw) => gw.number === number)!;
        await ctx.db.patch(week._id, { deadline, state });
      });
    await setWeek(1, game1Start - 7 * MS_PER_DAY, week1);
    await setWeek(2, game1Start - MS_PER_HOUR, week2);
    const corrected = new Date(game1Start - 3 * MS_PER_DAY).toISOString().slice(0, 19).replace("T", " ");
    serve({ drive: { text: fileWith("date", corrected, (row) => row.gameid === GAME_1) } });
    // The next two fetches, and one days later: told once, ever.
    for (const after of [FETCH_EVERY, 2 * FETCH_EVERY, 3 * MS_PER_DAY]) {
      vi.setSystemTime(T0 + after);
      await run(t);
    }
    expect(await games(t)).toEqual(before);
    const [alert, ...rest] = await alerts(t);
    expect(rest).toEqual([]);
    expect(alert).toMatchObject({ kind: "fetchFailed", names: [GAME_1] });
    expect(alert!.message).toContain(corrected);
  });

  // spec/11-live-points.md, Final: the week's points never move once it is final, so nor can a game that comes late (#758).
  describe("a game the file first has once its week is final", () => {
    const START = Math.min(...OE_FIXTURE_GAMES.map((g) => g.startedAt));

    test("isn't stored, and one alert names it, however often it is fetched", async () => {
      serve();
      const t = await season();
      await t.run(async (ctx) => {
        for (const week of await ctx.db.query("gameweeks").collect()) {
          await ctx.db.patch(week._id, { deadline: START - MS_PER_HOUR + (week.number - 1) * 7 * MS_PER_DAY, state: week.number === 1 ? "final" : "toCome" });
        }
      });
      for (const after of [0, FETCH_EVERY, 3 * MS_PER_DAY]) {
        vi.setSystemTime(T0 + after);
        await run(t);
      }
      expect(await games(t)).toEqual([]);
      expect(await series(t)).toEqual([]);
      const raised = await alerts(t);
      expect(raised.map(({ kind, names }) => [kind, names[0]]).sort()).toEqual([...GAME_IDS].sort().map((id) => ["fetchFailed", id]));
      expect(raised[0]!.message).toContain("in a final gameweek");
    });

    test("a season's final last week ends at the next season's first deadline, so its games load", async () => {
      const t = await season();
      await t.run(async (ctx) => {
        const weeks = await ctx.db.query("gameweeks").collect();
        for (const week of weeks) await ctx.db.patch(week._id, { deadline: START - (weeks.length + 1 - week.number) * MS_PER_DAY, state: "final" });
        const { competition, year, splits, settings, stages, madeUp } = (await ctx.db.query("seasons").first())!;
        const next = await ctx.db.insert("seasons", { competition, year: year + 1, splits, settings, stages, madeUp });
        await ctx.db.insert("gameweeks", { season: next, number: 1, split: 1, deadline: START - MS_PER_HOUR, state: "toCome" });
      });
      const loaded = await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: LCK.competition });
      expect(loaded.kept).toEqual([]);
      expect(await games(t)).toHaveLength(GAME_IDS.length);
    });
  });

  test("a complete game a later file marks partial stays as it is", async () => {
    serve();
    const t = await season();
    await run(t);
    serve({ drive: { text: fileWith("datacompleteness", "partial", (row) => row.gameid === GAME_1) } });
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect((await games(t)).every((g) => g.complete)).toBe(true);
    expect((await series(t)).map((s) => s.settledStatsIn)).toEqual([true]);
  });

  test("a season of 125 stored games, more than one read checks, still loads its new games", async () => {
    const t = await withStoredGames();
    await run(t);
    const loaded = await t.run((ctx) => Promise.all(GAME_IDS.map((id) => ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", id)).unique())));
    expect(loaded.map((game) => game?.matchDataKey !== undefined)).toEqual(GAME_IDS.map(() => true));
    expect(await alerts(t)).toEqual([]);
  }, 30_000);

  test("a fetch of 128 unchanged games reads under 8 KB a game, so a month of fetches stays under a quarter of 1 GB (#785)", async () => {
    const t = await withStoredGames();
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    const bytes = await bytesReadBy(() => run(t));
    // Read with its page and its stats, twice, a game was about 350 KB a fetch: 320 MB a day at 125 games.
    const games = STORED_GAMES + GAME_IDS.length;
    expect(bytes / games).toBeLessThan(8_000);
    const month = bytes * (MS_PER_DAY / FETCH_EVERY) * 31;
    expect(month).toBeLessThan(250_000_000);
  }, 30_000);

  test("a season not in play, before its first deadline, isn't fetched; nor is anything on the sim", async () => {
    serve();
    // convex-test's clock never runs back, so the test starts on 1 Dec 2026.
    vi.setSystemTime(Date.UTC(2026, 11, 1));
    const t = await season();
    await run(t);
    expect(calls).toEqual([]);
    vi.setSystemTime(T0);
    vi.stubEnv(SIM_SETTING, "true");
    await run(t);
    expect(calls).toEqual([]);
  });

  test("a season with no Drive id set alerts each run and loads nothing", async () => {
    serve();
    const t = await season({ driveId: null });
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(calls).toEqual([]);
    expect(await games(t)).toEqual([]);
    expect((await alerts(t)).map((a) => [a.kind, a.names])).toEqual([["fetchFailed", ["LCK 2027"]], ["fetchFailed", ["LCK 2027"]]]);
  });

  test.each([
    ["Drive refuses", { status: 403 }, "Drive answered 403"],
    ["Drive sends its quota page", { text: "<html>Quota exceeded</html>", type: "text/html; charset=utf-8" }, "Drive sent a page, not the file"],
    ["the file isn't Oracle's Elixir's", { text: "a,b\n1,2\n" }, "it has no gameid and league columns"],
  ])("a failed fetch alerts and loads nothing: %s", async (_, drive, why) => {
    serve({ drive });
    const t = await season();
    await run(t);
    expect(await games(t)).toEqual([]);
    const [alert, ...rest] = await alerts(t);
    expect(rest).toEqual([]);
    expect(alert).toMatchObject({ kind: "fetchFailed", names: ["LCK 2027"] });
    expect(alert!.message).toContain(why);
  });

  test.each([
    ["Drive", { drive: "hangs" }, "Oracle's Elixir's file couldn't be fetched"],
    ["Leaguepedia", { pages: "hangs" }, "Leaguepedia couldn't be read"],
  ] satisfies [string, Sources, string][])("a source that never answers is given up on, and alerts: %s", async (_, sources, why) => {
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort(new Error("timed out")));
    serve(sources);
    const t = await season();
    await run(t);
    const [alert, ...rest] = await alerts(t);
    expect(rest).toEqual([]);
    expect(alert).toMatchObject({ kind: "fetchFailed", names: ["LCK 2027"] });
    expect(alert!.message).toContain(why);
    expect(alert!.message).toContain("timed out");
  });

  test("a Leaguepedia page that can't be read holds back its own game only, and the alert names it", async () => {
    serve({ unreadable: [GAME_1!] });
    const t = await season();
    await run(t);
    const withPages = (await games(t)).filter((g) => g.matchDataKey !== undefined).map((g) => g.oeId);
    expect(withPages.sort()).toEqual(GAME_IDS.filter((id) => id !== GAME_1).sort());
    expect((await alerts(t)).map((a) => [a.kind, a.names])).toEqual([["fetchFailed", ["LCK 2027", GAME_1]]]);
  });

  test("a game with no Leaguepedia page yet keeps its series provisional, named once a day until the page comes", async () => {
    serve({ pages: GAME_IDS.filter((id) => id !== GAME_3) });
    const t = await season();
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect((await series(t))[0]).toMatchObject({ settledStatsIn: false });
    expect((await alerts(t)).map((a) => [a.kind, a.names])).toEqual([["noMatchData", [GAME_3]]]);

    vi.setSystemTime(T0 + MS_PER_DAY);
    await run(t);
    expect((await alerts(t)).filter((a) => a.kind === "noMatchData")).toHaveLength(2);

    serve();
    vi.setSystemTime(T0 + MS_PER_DAY + FETCH_EVERY);
    await run(t);
    expect((await series(t))[0]).toMatchObject({ settledStatsIn: true });
    expect(await alerts(t)).toHaveLength(2);
  });

  // spec/11-live-points.md, Live: a game a load can't place in a series raises an admin alert naming
  // its game id (Craig, 9 Dec 2026).
  test("a game no series holds is named once, by its game id", async () => {
    serve({ drive: { text: withoutGame1(() => true) } });
    const t = await season();
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    const unplaced = (await alerts(t)).filter((a) => a.kind === "unplacedGame");
    expect(unplaced.map((a) => a.names)).toEqual(GAME_IDS.slice(1).map((id) => [id]));
    expect(unplaced[0]!.message).toContain(`game ${GAME_IDS[1]} couldn't be placed in a series`);
  });

  test("a game no series holds is named in its own year's season, never another's (#768)", async () => {
    serve({ drive: { text: withoutGame1((row) => row.gameid !== GAME_3) } });
    const t = await season();
    await t.mutation(internal.world.season.loadSeason, { data: { ...LCK_2027, year: FIXTURE_YEAR } });
    await run(t);
    const unplaced = () =>
      t.run(async (ctx) => {
        const rows = (await ctx.db.query("alerts").collect()).filter((alert) => alert.kind === "unplacedGame");
        return Promise.all(rows.map(async (alert) => [(await ctx.db.get(alert.season!))!.year, ...alert.names]));
      });
    expect(await unplaced()).toEqual([[2027, GAME_IDS[1]]]);
    await t.mutation(internal.feeds.settled.alertUnplacedGames, { ...LCK, year: FIXTURE_YEAR });
    expect(await unplaced()).toEqual([[2027, GAME_IDS[1]], [FIXTURE_YEAR, GAME_3]]);
  });

  test("an empty fetch after a match day the live feed watched names the day once, after the next day ends", async () => {
    // The file holds another league's rows only: nothing came back for the LCK.
    serve({ drive: { text: OE_FIXTURE_TEXT.replaceAll(",LCK,", ",LEC,") } });
    const t = await season();
    /** Tue 12 Jan 2027, 19:00 KST: a game watched. */
    const watchedAt = Date.UTC(2027, 0, 12, 10);
    await t.run(async (ctx) => {
      const lck = (await ctx.db.query("seasons").first())!;
      await ctx.db.insert("liveFrames", { esportsGameId: "1", season: lck._id, state: "finished", since: watchedAt, readAt: watchedAt, reading: null });
      // A game watched today, whose next day hasn't ended, isn't named yet.
      await ctx.db.insert("liveFrames", { esportsGameId: "2", season: lck._id, state: "finished", since: T0, readAt: T0, reading: null });
    });
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(await games(t)).toEqual([]);
    expect((await alerts(t)).map((a) => [a.kind, a.names])).toEqual([["noNewGames", ["LCK 2027", "2027-01-12"]]]);
  });

  test("a match day whose games came in raises nothing", async () => {
    serve();
    const t = await season();
    const startedAt = OE_FIXTURE_GAMES.find((g) => g.gameId === GAME_1)!.startedAt;
    await t.run(async (ctx) => {
      const lck = (await ctx.db.query("seasons").first())!;
      await ctx.db.insert("liveFrames", { esportsGameId: "1", season: lck._id, state: "finished", since: startedAt, readAt: startedAt, reading: null });
    });
    await run(t);
    expect(await alerts(t)).toEqual([]);
  });
});
