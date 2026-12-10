import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { SIM_SETTING } from "../admin/clock";
import { LEAGUEPEDIA_PAGES } from "../feeds/fixtures/leaguepedia.fixture";
import { OE_FIXTURE_GAMES, OE_FIXTURE_TEXT } from "../feeds/fixtures/oe.fixture";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

/** Thu 14 Jan 2027, 12:00 KST: after Week 1's deadline, with Week 4 still to come, so LCK 2027 is in play. */
const T0 = Date.UTC(2027, 0, 14, 3);
const DRIVE_ID = "1AbCdEf";
const FETCH_EVERY = LCK_2027.settings.settled.fetchEveryHours * MS_PER_HOUR;
const GAME_IDS = OE_FIXTURE_GAMES.map((g) => g.gameId);
const [GAME_1, , GAME_3] = GAME_IDS;

/** What each source answers: Drive's file or a status, and the Leaguepedia pages it holds by game id. */
interface Sources {
  drive?: { text: string; type?: string } | { status: number };
  pages?: string[];
}

const calls: string[] = [];

/** Stands in for the network: Drive, Leaguepedia, and anything else (Resend) refused. */
function serve({ drive = { text: OE_FIXTURE_TEXT }, pages = GAME_IDS }: Sources = {}) {
  vi.stubGlobal("fetch", (url: string) => {
    calls.push(url);
    if (url.startsWith("https://drive.usercontent.google.com/")) {
      if ("status" in drive) return Promise.resolve(new Response("", { status: drive.status }));
      return Promise.resolve(new Response(drive.text, { headers: { "content-type": drive.type ?? "text/csv" } }));
    }
    if (url.startsWith("https://lol.fandom.com/api.php")) {
      const titles = new URL(url).searchParams.get("titles")!.split("|");
      const answer = titles.map((title) => {
        const gameId = title.slice("V5 data:".length).replaceAll(" ", "_");
        return pages.includes(gameId)
          ? { title, revisions: [{ slots: { main: { content: JSON.stringify(LEAGUEPEDIA_PAGES[gameId]) } } }] }
          : { title, missing: true };
      });
      return Promise.resolve(Response.json({ query: { pages: answer } }));
    }
    return Promise.reject(new Error("No network in tests."));
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
  calls.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function season({ driveId = DRIVE_ID }: { driveId?: string | null } = {}) {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  if (driveId !== null) await t.mutation(internal.feeds.settled.setOeFile, { competition: "LCK", year: 2027, driveId });
  return t;
}

type Test = Awaited<ReturnType<typeof season>>;

const run = (t: Test) => t.action(internal.outbound.settledStats.fetchDueSeasons, {});
const alerts = (t: Test) => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).map(({ kind, message, names }) => ({ kind, message, names })));
const games = (t: Test) => t.run((ctx) => ctx.db.query("games").collect());
const series = (t: Test) => t.run((ctx) => ctx.db.query("series").collect());
const driveCalls = () => calls.filter((url) => url.includes("drive.usercontent")).length;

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

  test("a season is fetched once its hours are up, and games already in are left as they are", async () => {
    serve();
    const t = await season();
    await run(t);
    const firstLoad = (await games(t)).map((g) => g._creationTime);
    vi.setSystemTime(T0 + FETCH_EVERY - MS_PER_HOUR);
    await run(t);
    expect(driveCalls()).toBe(1);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    expect(driveCalls()).toBe(2);
    expect(calls.filter((url) => url.includes("lol.fandom.com"))).toHaveLength(1);
    expect((await games(t)).map((g) => g._creationTime)).toEqual(firstLoad);
  });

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
    const withoutGame1 = OE_FIXTURE_TEXT.split("\n").filter((line) => !line.includes(GAME_1!)).join("\n");
    serve({ drive: { text: withoutGame1 } });
    const t = await season();
    await run(t);
    vi.setSystemTime(T0 + FETCH_EVERY);
    await run(t);
    const unplaced = (await alerts(t)).filter((a) => a.kind === "unplacedGame");
    expect(unplaced.map((a) => a.names)).toEqual(GAME_IDS.slice(1).map((id) => [id]));
    expect(unplaced[0]!.message).toContain(`game ${GAME_IDS[1]} couldn't be placed in a series`);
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
