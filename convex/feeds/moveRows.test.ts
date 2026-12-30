// Games stored before #1205, each holding its Oracle's Elixir rows on its sides and its stats: they still settle
// and check as before, and the mover puts each game's rows in `gameRows`.
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS } from "./fixtures/oe.fixture";
import { leaguepediaPage } from "./fixtures/leaguepedia.fixture";
import { leaguepediaGameKey } from "./leaguepedia";
import { rowsFingerprint } from "./oraclesElixir";

const GAME_IDS = OE_FIXTURE_GAMES.map((g) => g.gameId);

/** The fixture's series loaded, then each game's rows put back on its sides and stats, as before #1205. */
async function storedBefore1205() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  await t.run(async (ctx) => {
    for (const { _id, game, rows } of await ctx.db.query("gameRows").collect()) {
      const stored = (await ctx.db.get(game))!;
      const sideRow = (team: string) => rows.find((row) => row.position === "team" && row.teamid === team)!;
      const blueTeam = (await ctx.db.get(stored.blue.team))!.oeId;
      const redTeam = (await ctx.db.get(stored.red.team))!.oeId;
      await ctx.db.patch(game, { blue: { ...stored.blue, raw: sideRow(blueTeam) }, red: { ...stored.red, raw: sideRow(redTeam) }, sent: undefined });
      for (const stats of await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game)).collect()) {
        await ctx.db.patch(stats._id, { raw: rows.find((row) => Number(row.participantid) === stats.participantId)! });
      }
      await ctx.db.delete(_id);
    }
  });
  return t;
}

const settled = (t: Awaited<ReturnType<typeof storedBefore1205>>) => t.run(async (ctx) => (await ctx.db.query("series").unique())!.settledStatsIn);
const loadPages = async (t: Awaited<ReturnType<typeof storedBefore1205>>) => {
  for (const gameId of GAME_IDS) {
    await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key: leaguepediaGameKey(gameId), payload: leaguepediaPage(gameId), league: OE_FIXTURE_LEAGUE });
  }
};
/** Each game's rows as a fingerprint, the same whichever order they are kept in. */
const fingerprints = (t: Awaited<ReturnType<typeof storedBefore1205>>) =>
  t.run(async (ctx) => {
    const games = await ctx.db.query("games").collect();
    return Promise.all(games.map(async (game) => rowsFingerprint((await ctx.db.query("gameRows").withIndex("by_game", (q) => q.eq("game", game._id)).unique())!.rows)));
  });

describe("games stored before #1205", () => {
  test("still settle from the rows they hold, and the file's check still knows them unchanged", async () => {
    const t = await storedBefore1205();
    await loadPages(t);
    expect(await settled(t)).toBe(true);
    const games = OE_FIXTURE_GAMES.map((game) => ({ gameId: game.gameId, fingerprint: "unchanged", date: game.teams[0].raw.date!, complete: true }));
    const { toLoad } = await t.query(internal.feeds.settled.gamesToLoad, { league: OE_FIXTURE_LEAGUE, games });
    expect(toLoad).toEqual(GAME_IDS);
  });

  test("the mover puts each game's rows in their own row, leaving its date, league and year, and the series still settles", async () => {
    const t = await storedBefore1205();
    const before = await t.run(async (ctx) => (await ctx.db.query("games").collect()).map((game) => game.rowsFingerprint));
    await t.mutation(internal.feeds.moveRows.moveRows, {});
    await t.finishAllScheduledFunctions(() => {});
    const { games, stats } = await t.run(async (ctx) => ({ games: await ctx.db.query("games").collect(), stats: await ctx.db.query("gameStats").collect() }));
    expect(games.flatMap((game) => [game.blue.raw, game.red.raw])).toEqual(games.flatMap(() => [undefined, undefined]));
    expect(stats.map((row) => row.raw)).toEqual(stats.map(() => undefined));
    const { date, league, year } = OE_FIXTURE_GAMES[0]!.teams[0].raw;
    expect(games[0]!.sent).toEqual({ date, league, year });
    expect(await fingerprints(t)).toEqual(before);
    await loadPages(t);
    expect(await settled(t)).toBe(true);
  });

  test("a game moved twice keeps one row", async () => {
    const t = await storedBefore1205();
    await t.mutation(internal.feeds.moveRows.moveRows, {});
    await t.mutation(internal.feeds.moveRows.moveRows, {});
    expect(await t.run(async (ctx) => (await ctx.db.query("gameRows").collect()).length)).toBe(GAME_IDS.length);
  });
});
