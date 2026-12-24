// Games stored before #785, each holding its own Leaguepedia page: they still settle, and the mover
// puts each page in `gamePages`.
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS } from "./fixtures/oe.fixture";
import { leaguepediaPage } from "./fixtures/leaguepedia.fixture";
import { leaguepediaGameKey } from "./leaguepedia";

const GAME_IDS = OE_FIXTURE_GAMES.map((g) => g.gameId);

/** The fixture's series loaded with every page, then each page put back on its game, as before #785. */
async function storedBefore785() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  for (const gameId of GAME_IDS) {
    await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key: leaguepediaGameKey(gameId), payload: leaguepediaPage(gameId), league: OE_FIXTURE_LEAGUE });
  }
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("gamePages").collect()) {
      await ctx.db.patch(row.game, { matchData: row.page, rowsFingerprint: undefined });
      await ctx.db.delete(row._id);
    }
  });
  return t;
}

const settled = (t: Awaited<ReturnType<typeof storedBefore785>>) => t.run(async (ctx) => (await ctx.db.query("series").unique())!.settledStatsIn);

describe("games stored before #785", () => {
  test("one loaded again still joins the page it holds, and its series stays settled", async () => {
    const t = await storedBefore785();
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
    expect(await settled(t)).toBe(true);
    const stats = await t.run((ctx) => ctx.db.query("gameStats").collect());
    expect(stats.some((row) => row.soloKills !== undefined)).toBe(true);
  });

  test("the mover puts each page in its own row, and the series still settles", async () => {
    const t = await storedBefore785();
    const pages = new Map(await t.run(async (ctx) => (await ctx.db.query("games").collect()).map((game) => [game._id, game.matchData] as const)));
    await t.mutation(internal.feeds.movePages.movePages, {});
    await t.finishAllScheduledFunctions(() => {});
    const games = await t.run((ctx) => ctx.db.query("games").collect());
    expect(games.map((game) => game.matchData)).toEqual(GAME_IDS.map(() => undefined));
    const moved = await t.run((ctx) => ctx.db.query("gamePages").collect());
    expect(new Map(moved.map((row) => [row.game, row.page]))).toEqual(pages);
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
    expect(await settled(t)).toBe(true);
  });

  test("a page loaded after the move replaces its row, never adds one", async () => {
    const t = await storedBefore785();
    await t.mutation(internal.feeds.movePages.movePages, {});
    const [gameId] = GAME_IDS;
    await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId: gameId!, key: leaguepediaGameKey(gameId!), payload: leaguepediaPage(gameId!), league: OE_FIXTURE_LEAGUE });
    expect(await t.run(async (ctx) => (await ctx.db.query("gamePages").collect()).length)).toBe(GAME_IDS.length);
  });
});
