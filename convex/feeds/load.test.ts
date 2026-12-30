import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { groupSeries, isFinalSeries } from "../world/series";
import { OE_2025_BRION_DRX } from "../scoring/scoring.fixture";
import { SPEC_FINAL, SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { BRION, DRX, gameOnePlayer, OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1, OE_SERIES_GAMES, playerIn } from "./fixtures/oe.fixture";
import { leaguepediaPage } from "./fixtures/leaguepedia.fixture";
import { leaguepediaGameKey } from "./leaguepedia";
import type { OeRow } from "./oraclesElixir";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { storedSeriesGames } from "../stats/storedSeries";
import { pickKey } from "../squads/squad";
import { LEC_2027 } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { OE_2026_GAMES } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";

const GAME_IDS = OE_FIXTURE_GAMES.map((g) => g.gameId);
const [, GAME_2, GAME_3] = OE_FIXTURE_GAMES;

async function loaded() {
  const t = convexTest(schema, modules);
  await loadRows(t, OE_FIXTURE_ROWS);
  return t;
}
type Test = Awaited<ReturnType<typeof loaded>>;

/** Rows of Oracle's Elixir's file loaded, as the LCK's. */
const loadRows = (t: Test, rows: OeRow[]) => t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });

const loadPage = (t: Test, gameId: string, payload: unknown = leaguepediaPage(gameId)) =>
  t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key: leaguepediaGameKey(gameId), payload, league: OE_FIXTURE_LEAGUE });

/** Everything stored, with each row's ids swapped for the feed's, to compare across loads. */
function snapshot(t: Test) {
  return t.run(async (ctx) => {
    const all = async <T extends "teams" | "players" | "series" | "games" | "gameLineups" | "gameStats" | "gameRows">(table: T) =>
      ctx.db.query(table).collect();
    const teams = await all("teams");
    const players = await all("players");
    const games = await all("games");
    const teamOe = (id: string) => teams.find((x) => x._id === id)!.oeId;
    const playerOe = (id: string) => players.find((x) => x._id === id)!.oeId;
    const gameOe = (id: string | undefined) => games.find((x) => x._id === id)!.oeId;
    const series = await all("series");
    return {
      teams: teams.map((x) => [x.oeId, x.name]),
      players: players.map((x) => [x.oeId, x.handle]),
      series: series.map((s) => ({ ...s, _id: 0, _creationTime: 0, firstGame: gameOe(s.firstGame), teams: s.teams.map(teamOe) })),
      games: games.map((g) => ({
        oeId: g.oeId, gameNumber: g.gameNumber, winner: teamOe(g.winner), blue: { ...g.blue, team: teamOe(g.blue.team) },
        red: { ...g.red, team: teamOe(g.red.team) }, sent: g.sent, matchDataKey: g.matchDataKey, inSeries: g.series !== undefined,
      })),
      rows: (await all("gameRows")).map((r) => ({ game: gameOe(r.game), rows: r.rows })),
      lineups: (await all("gameLineups")).map((l) => ({ game: gameOe(l.game), player: playerOe(l.player), team: teamOe(l.team), role: l.role, champion: l.champion })),
      stats: (await all("gameStats")).map((s) => ({ ...s, _id: 0, _creationTime: 0, game: gameOe(s.game), player: playerOe(s.player) })),
    };
  });
}

/** How many of the one stored series' games each pick has, by `pickKey`, read as Points reads them. */
const seriesGames = (t: Test) =>
  t.run(async (ctx) => {
    const picks = await storedSeriesGames(ctx, (await ctx.db.query("series").unique())!, await teamCodesOf(ctx, OE_FIXTURE_LEAGUE), new Set());
    return Object.fromEntries([...picks].map(([key, played]) => [key, played.games.length]));
  });

const statsOf = (snap: Awaited<ReturnType<typeof snapshot>>, gameId: string, playerName: string) =>
  snap.stats.find((s) => s.game === gameId && s.player === gameOnePlayer(playerName).playerId)!;

/** A game's Oracle's Elixir rows as kept, in their own table (#1205). */
const rowsOf = (snap: Awaited<ReturnType<typeof snapshot>>, gameId: string) => snap.rows.filter((r) => r.game === gameId).map((r) => r.rows);

/** Each game's players' solo kills and steals as stored, where either isn't 0. */
const extrasStored = (snap: Awaited<ReturnType<typeof snapshot>>) =>
  snap.stats.filter((s) => (s.soloKills ?? 0) + (s.steals ?? 0) > 0).map((s) => ({ game: s.game, player: s.player, soloKills: s.soloKills, steals: s.steals }));

describe("loadOracleElixir", () => {
  test("a series appears with its two teams, its games, and who played each in which role on which champion", async () => {
    const snap = await snapshot(await loaded());
    const [expected] = groupSeries(OE_SERIES_GAMES).series;
    expect(snap.series).toHaveLength(1);
    expect(snap.series[0]).toMatchObject({ firstGame: GAME_IDS[0], teams: [BRION, DRX], score: expected!.score, endedAt: expected!.endedAt });
    expect(snap.games.map((g) => [g.oeId, g.gameNumber, g.inSeries])).toEqual(GAME_IDS.map((id, i) => [id, i + 1, true]));
    expect(snap.teams.map(([id]) => id).sort()).toEqual([BRION, DRX].sort());
    expect(snap.lineups.filter((l) => l.game === GAME_IDS[0])).toHaveLength(10);
    const clozer = gameOnePlayer("Clozer");
    expect(snap.lineups).toContainEqual({ game: GAME_IDS[0], player: clozer.playerId, team: BRION, role: "mid", champion: clozer.champion });
  });

  test("every stat the scoring reads is held for each player in each game, with the source's row", async () => {
    const snap = await snapshot(await loaded());
    expect(snap.stats).toHaveLength(30);
    const clozer = OE_2025_BRION_DRX.clozer;
    expect(statsOf(snap, GAME_IDS[0]!, "Clozer")).toMatchObject({
      kills: clozer.kills, deaths: clozer.deaths, assists: clozer.assists, goldLeadAt: clozer.goldLeadAt,
      firstBlood: clozer.firstBlood, biggestMultikill: clozer.biggestMultikill,
    });
    expect(statsOf(snap, GAME_IDS[0]!, "Clozer")).not.toHaveProperty("raw");
    expect(statsOf(snap, GAME_IDS[0]!, "Clozer").soloKills).toBeUndefined();
    // The source's rows are each game's one row in a table of their own, so reading its stats stays small.
    const [rows, ...more] = rowsOf(snap, GAME_IDS[0]!);
    expect(more).toEqual([]);
    expect(rows).toContainEqual(gameOnePlayer("Clozer").raw);
    expect(rows).toHaveLength(OE_FIXTURE_ROWS.filter((row) => row.gameid === GAME_IDS[0]).length);
  });

  test("the coach's lines are held for both sides of each game", async () => {
    const snap = await snapshot(await loaded());
    const game1 = snap.games.find((g) => g.oeId === GAME_IDS[0])!;
    const { won, firstTower, drakes, barons, elders } = OE_2025_BRION_DRX.brion;
    expect(game1.blue).toEqual({ team: BRION, won, firstTower, drakes, barons, elders });
    expect(rowsOf(snap, GAME_IDS[0]!)[0]).toContainEqual(OE_GAME_1.teams[0].raw);
    const { date, league, year } = OE_GAME_1.teams[0].raw;
    expect(game1.sent).toEqual({ date, league, year });
    expect(game1.red).toMatchObject({ team: DRX, won: false, drakes: 0, barons: 0, elders: 0 });
    expect(game1.winner).toBe(BRION);
  });

  test("a game out of sequence is left unplaced, and the rest still load", async () => {
    const t = convexTest(schema, modules);
    const rows = OE_FIXTURE_ROWS.filter((row) => row.gameid !== GAME_IDS[0]);
    expect(await loadRows(t, rows)).toMatchObject({
      games: 2, unplaced: GAME_IDS.slice(1), kept: [],
    });
    const snap = await snapshot(t);
    expect(snap.series).toEqual([]);
    expect(snap.games.every((g) => !g.inSeries)).toBe(true);
  });
});

describe("loadLeaguepedia", () => {
  test("the saved pages load into each player's stats by participant id, matching the scoring's fixture", async () => {
    const t = await loaded();
    for (const id of GAME_IDS) await loadPage(t, id);
    const snap = await snapshot(t);
    expect(statsOf(snap, GAME_IDS[0]!, "Clozer")).toMatchObject({ soloKills: OE_2025_BRION_DRX.clozer.soloKills, steals: OE_2025_BRION_DRX.clozer.steals });
    expect(extrasStored(snap)).toEqual([
      { game: GAME_2!.gameId, player: playerIn(GAME_2!, "Sponge").playerId, soloKills: 0, steals: 1 },
      { game: GAME_3!.gameId, player: playerIn(GAME_3!, "Ucal").playerId, soloKills: 2, steals: 0 },
    ]);
    expect(snap.games.map((g) => g.matchDataKey)).toEqual(GAME_IDS.map((id) => leaguepediaGameKey(id)));
  });

  test("the series turns final 3 hours after it ends, once every game's page is in", async () => {
    const t = await loaded();
    for (const id of GAME_IDS.slice(0, 2)) await loadPage(t, id);
    const before = { ...(await snapshot(t)).series[0]!, listed: null };
    expect(before).toMatchObject({ settledStatsIn: false, waiting: [`${GAME_IDS[2]}: no Leaguepedia page "${leaguepediaGameKey(GAME_IDS[2]!)}"`] });
    expect(isFinalSeries(before, SPEC_FINAL, before.endedAt + 10 * MS_PER_HOUR)).toBe(false);
    await loadPage(t, GAME_IDS[2]!);
    const after = { ...(await snapshot(t)).series[0]!, listed: null };
    expect(after).toMatchObject({ settledStatsIn: true, waiting: [] });
    expect(isFinalSeries(after, SPEC_FINAL, after.endedAt + SPEC_FINAL_AFTER_MS - 1)).toBe(false);
    expect(isFinalSeries(after, SPEC_FINAL, after.endedAt + SPEC_FINAL_AFTER_MS)).toBe(true);
  });

  test("a game not loaded yet, or a page with a field missing, throws", async () => {
    const t = await loaded();
    await expect(loadPage(t, "LOLTMNT03_000000", leaguepediaPage(GAME_IDS[0]!))).rejects.toThrow("No game LOLTMNT03_000000: load Oracle's Elixir's rows first.");
    await expect(loadPage(t, GAME_IDS[0]!, { info: leaguepediaPage(GAME_IDS[0]!) })).rejects.toThrow("Match data has no participants.");
  });
});

describe("re-running a load", () => {
  test("loading the same rows again changes nothing but the series' version, and keeps Leaguepedia's join", async () => {
    const t = await loaded();
    await loadPage(t, GAME_3!.gameId);
    const first = await snapshot(t);
    expect(first.series).toMatchObject([{ version: 2 }]);
    await loadRows(t, OE_FIXTURE_ROWS);
    expect(await snapshot(t)).toEqual({ ...first, series: first.series.map((one) => ({ ...one, version: 3 })) });
  });

  test("a player who changes handle keeps the one his picks name him by, his old games and new (DA-606)", async () => {
    const t = convexTest(schema, modules);
    const [gameOne, ...later] = OE_FIXTURE_GAMES.map((game) => OE_FIXTURE_ROWS.filter((row) => row.gameid === game.gameId));
    await loadRows(t, gameOne!);
    const renamed = later.flat().map((row) => (row.playername === "Clozer" ? { ...row, playername: "ClozerNew" } : row));
    await loadRows(t, renamed);
    const games = await seriesGames(t);
    expect(games[pickKey({ id: "Clozer", teamId: "BRO", role: "mid" })]).toBe(3);
    expect(games[pickKey({ id: "ClozerNew", teamId: "BRO", role: "mid" })]).toBeUndefined();
    // Shown under the new name (Craig, 8 Dec 2026, #685), and renamed back, under his first.
    const clozer = () => t.run((ctx) => ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique());
    expect(await clozer()).toMatchObject({ handle: "Clozer", name: "ClozerNew" });
    await loadRows(t, later.flat());
    expect(await clozer()).toMatchObject({ handle: "Clozer", name: "Clozer" });
  });

  // spec/11-live-points.md, Final: "shown under the new name" (Craig, 8 Dec 2026), whatever order games load in.
  test("a player is stored with the nationality his league's roster gives him, and one stored before gets it on his next load (spec/16, Flags)", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    // Clozer's rows as an LEC player on 2027's roster, under a feed id of his own; of the rest only Hype is on it too.
    const rows = OE_FIXTURE_ROWS.map((row) => ({ ...row, league: "LEC", ...(row.playername === "Clozer" ? { playername: "Yike" } : {}) }));
    const loadLec = () => t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: "LEC" });
    const nationalities = () => t.run(async (ctx) => (await ctx.db.query("players").collect()).filter((player) => player.nationality !== undefined).map(({ handle, nationality }) => [handle, nationality]));
    await loadLec();
    expect(await nationalities()).toEqual([["Yike", "Sweden"], ["Hype", "South Korea"]]);
    // The eight others on no LEC roster: an admin hears of each once, however often he plays or is loaded.
    const alerted = () => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).filter((alert) => alert.kind === "noNationality").map(({ names }) => names[0]));
    const flagless = await t.run(async (ctx) => (await ctx.db.query("players").collect()).filter((player) => player.nationality === undefined).map(({ handle }) => handle));
    expect((await alerted()).sort()).toEqual([...flagless].sort());
    expect(flagless).toHaveLength(8);
    await t.run(async (ctx) => {
      for (const player of await ctx.db.query("players").collect()) await ctx.db.patch(player._id, { nationality: undefined });
    });
    await loadLec();
    expect(await nationalities()).toEqual([["Yike", "Sweden"], ["Hype", "South Korea"]]);
    expect(await alerted()).toHaveLength(8);
  });

  test("an older game corrected after a rename leaves the new names, a player's and a team's; a later game back under the old ones shows them", async () => {
    const t = convexTest(schema, modules);
    /** The fixture's series again, `days` later. */
    const seriesAfter = (days: number) =>
      OE_FIXTURE_ROWS.map((row) => ({
        ...row,
        gameid: `${row.gameid}-${days}`,
        date: new Date(Date.parse(`${row.date}Z`) + days * MS_PER_DAY).toISOString().slice(0, 19).replace("T", " "),
      }));
    const renamed = (rows: OeRow[]) =>
      rows.map((row) => ({ ...row, playername: row.playername === "Clozer" ? "ClozerNew" : row.playername!, teamname: row.teamid === BRION ? "BRION New" : row.teamname! }));
    const names = () =>
      t.run(async (ctx) => {
        const clozer = await ctx.db.query("players").withIndex("by_oeId", (q) => q.eq("oeId", gameOnePlayer("Clozer").playerId)).unique();
        const brion = await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", BRION)).unique();
        return [clozer!.name ?? clozer!.handle, brion!.name];
      });
    const oldNames = ["Clozer", OE_FIXTURE_ROWS.find((row) => row.teamid === BRION)!.teamname];
    const newNames = ["ClozerNew", "BRION New"];
    await loadRows(t, OE_FIXTURE_ROWS);
    await loadRows(t, renamed(seriesAfter(3)));
    expect(await names()).toEqual(newNames);
    // Corrected one by one, and an older series loaded for the first time.
    for (const gameId of GAME_IDS) await loadRows(t, OE_FIXTURE_ROWS.filter((row) => row.gameid === gameId));
    await loadRows(t, seriesAfter(-3));
    expect(await names()).toEqual(newNames);
    // The latest series' own last game corrected to the old names: it is the latest, so it says them.
    await loadRows(t, seriesAfter(3).filter((row) => row.gameid === `${GAME_IDS.at(-1)}-3`));
    expect(await names()).toEqual(oldNames);
    await loadRows(t, renamed(seriesAfter(6)));
    expect(await names()).toEqual(newNames);
    await loadRows(t, seriesAfter(9));
    expect(await names()).toEqual(oldNames);
    // One load with the newer series first in the file.
    await loadRows(t, [...renamed(seriesAfter(15)), ...seriesAfter(12)]);
    expect(await names()).toEqual(newNames);
    // The latest game's start put right too, ten minutes earlier: still the latest.
    const latest = seriesAfter(15).filter((row) => row.gameid === `${GAME_IDS.at(-1)}-15`);
    await loadRows(t, latest.map((row) => ({ ...row, date: new Date(Date.parse(`${row.date}Z`) - 10 * MS_PER_MINUTE).toISOString().slice(0, 19).replace("T", " ") })));
    expect(await names()).toEqual(oldNames);
    // A later forfeit names nobody.
    await t.run(async (ctx) => {
      const { teams, score } = (await ctx.db.query("series").first())!;
      const at = Date.parse(`${latest[0]!.date}Z`) + 30 * MS_PER_DAY;
      await ctx.db.insert("series", { teams, score, forfeitAt: at, endedAt: at, settledStatsIn: true, waiting: [] });
    });
    await loadRows(t, renamed(seriesAfter(18)));
    expect(await names()).toEqual(newNames);
  });

  test("a team's games under a past Oracle's Elixir id score under its code (DA-604)", async () => {
    const games = await seriesGames(await loaded());
    expect(games[pickKey({ id: "KRX", teamId: "KRX", role: "coach" })]).toBe(3);
    expect(games[pickKey({ id: "BRO", teamId: "BRO", role: "coach" })]).toBe(3);
  });

  test("a game 2 loaded before its game 1 joins the series once game 1 lands, and the series settles", async () => {
    const t = convexTest(schema, modules);
    const load = (gameId: string) => loadRows(t, OE_FIXTURE_ROWS.filter((row) => row.gameid === gameId));
    const [first, second, third] = GAME_IDS;
    expect((await load(second!)).unplaced).toEqual([second]);
    await loadPage(t, second!);
    for (const gameId of [first!, third!]) {
      expect((await load(gameId)).unplaced).toEqual([]);
      await loadPage(t, gameId);
    }
    const snap = await snapshot(t);
    expect(snap.series).toHaveLength(1);
    expect(snap.series[0]).toMatchObject({ firstGame: first, score: groupSeries(OE_SERIES_GAMES).series[0]!.score, settledStatsIn: true, waiting: [] });
    expect(snap.games.every((g) => g.inSeries)).toBe(true);
  });

  test("a remade game 1's replay takes its place when it loads later: one series, known by the replay (SC-620)", async () => {
    const t = convexTest(schema, modules);
    const remakeRows = OE_FIXTURE_ROWS.filter((row) => row.gameid === GAME_IDS[0]).map((row) => ({ ...row, gameid: "remake", date: row.date!.replace(/ .*/, " 05:00:00") }));
    await loadRows(t, remakeRows);
    expect((await loadRows(t, OE_FIXTURE_ROWS)).unplaced).toEqual(["remake"]);
    const snap = await snapshot(t);
    expect(snap.series.map((s) => [s.firstGame, s.score])).toEqual([[GAME_IDS[0], groupSeries(OE_SERIES_GAMES).series[0]!.score]]);
    expect(snap.games.filter((g) => !g.inSeries).map((g) => g.oeId)).toEqual(["remake"]);
  });

  test("a corrected game reaches its settled series: marked partial it waits again, and corrected back it settles", async () => {
    const t = await loaded();
    for (const id of GAME_IDS) await loadPage(t, id);
    const reload = (complete: string) => {
      const rows = OE_FIXTURE_ROWS.filter((row) => row.gameid === GAME_IDS[1]).map((row) => ({ ...row, datacompleteness: complete }));
      return loadRows(t, rows);
    };
    await reload("partial");
    expect((await snapshot(t)).series[0]).toMatchObject({ settledStatsIn: false, waiting: [`${GAME_IDS[1]}: Oracle's Elixir marks it partial`] });
    await reload("complete");
    expect((await snapshot(t)).series[0]).toMatchObject({ settledStatsIn: true, waiting: [] });
  });

  test("a game corrected out of its series no longer holds it back: the series settles without it", async () => {
    const t = await loaded();
    const [first, second, third] = GAME_IDS;
    for (const id of [first!, second!]) await loadPage(t, id);
    const renumbered = OE_FIXTURE_ROWS.filter((row) => row.gameid === third).map((row) => ({ ...row, game: "5" }));
    expect((await loadRows(t, renumbered)).unplaced).toEqual([third]);
    expect((await snapshot(t)).series[0]).toMatchObject({ settledStatsIn: true, waiting: [] });
  });

  test("a pair's 40 games load one at a time inside Convex's limits, and every series settles", async () => {
    const t = convexTest({ schema, modules, transactionLimits: true });
    const PAIR = ["Hanwha Life Esports", "T1"];
    const GAMES = 40;
    const played = OE_2026_GAMES.filter((g) => g.teams.every((team) => PAIR.includes(team.teamName))).sort((a, b) => a.startedAt - b.startedAt);
    // 2026's real games with their real pages, then the same games a year on, as a second season stores them.
    const yearOn = (id: string) => `${id}-2027`;
    const seasons = [
      { idOf: (id: string) => id, dateOf: (date: string) => date },
      { idOf: yearOn, dateOf: (date: string) => date.replace("2026-", "2027-") },
    ];
    const games = seasons
      .flatMap(({ idOf, dateOf }) =>
        played.map((game) => ({
          gameId: idOf(game.gameId),
          gameNumber: game.gameNumber,
          rows: [...game.players, ...game.teams].map(({ raw }) => ({ ...raw, gameid: idOf(game.gameId), date: dateOf(raw.date!) })),
          page: leaguepedia2026Pages().get(leaguepediaGameKey(game.gameId)),
        })),
      )
      .slice(0, GAMES);
    expect(games).toHaveLength(GAMES);
    for (const [i, { gameId, rows, page }] of games.entries()) {
      try {
        expect((await loadRows(t, rows)).unplaced).toEqual([]);
        await loadPage(t, gameId, page);
      } catch (cause) {
        throw new Error(`Game ${i + 1} of ${GAMES}: ${String(cause)}`, { cause });
      }
    }
    const series = await t.run((ctx) => ctx.db.query("series").collect());
    expect(series).toHaveLength(games.filter(({ gameNumber }) => gameNumber === 1).length);
    expect(series.filter((s) => !s.settledStatsIn)).toEqual([]);
  }, 120_000);

  test("a corrected row replaces what the game held", async () => {
    const t = await loaded();
    const clozer = gameOnePlayer("Clozer");
    const rows = OE_FIXTURE_ROWS.map((row) => (row === clozer.raw ? { ...row, kills: "5" } : row));
    await loadRows(t, rows);
    const snap = await snapshot(t);
    expect(statsOf(snap, GAME_IDS[0]!, "Clozer")).toMatchObject({ kills: 5 });
    expect(rowsOf(snap, GAME_IDS[0]!)).toEqual([expect.arrayContaining([{ ...clozer.raw, kills: "5" }])]);
    expect(snap.stats).toHaveLength(30);
    expect(snap.series).toHaveLength(1);
  });
});
