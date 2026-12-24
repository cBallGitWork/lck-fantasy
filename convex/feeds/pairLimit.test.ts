// A pair's games pile up season on season, and each new one regroups them all (#785, story 2): with
// each page stored apart, the regroup reads small rows. With the pages on the games it read past
// Convex's 16 MiB at about 100.
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { OE_FIXTURE_LEAGUE, OE_GAME_1 } from "./fixtures/oe.fixture";
import { leaguepediaGameKey } from "./leaguepedia";
import type { OeRow } from "./oraclesElixir";
import { MS_PER_DAY } from "../../shared/time";

/** Stored before the new one: more than four years of HLE v T1, who played 26 in 2026. */
const STORED = 150;
/** Loaded a few at a time, as one write is limited too. */
const PER_LOAD = 25;

/** BRION v DRX's game 1 as the `n`th day's one-game series, each its own game id and date. */
function gameOn(n: number): OeRow[] {
  const date = new Date(OE_GAME_1.startedAt + n * MS_PER_DAY).toISOString().slice(0, 19).replace("T", " ");
  return [...OE_GAME_1.players, ...OE_GAME_1.teams].map(({ raw }) => ({ ...raw, gameid: `PAIR_${n}`, date, game: "1" }));
}

test("a new game loads for a pair with 150 stored games, each with its page, inside Convex's limits", async () => {
  const t = convexTest({ schema, modules, transactionLimits: true });
  const load = (rows: OeRow[]) => t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });
  /** About 150 KB, as 2026's pages were. */
  const page = "x".repeat(150_000);
  for (let n = 0; n < STORED; n += PER_LOAD) await load(Array.from({ length: PER_LOAD }, (_, i) => gameOn(n + i)).flat());
  const games = await t.run(async (ctx) => (await ctx.db.query("games").collect()).map((game) => game._id));
  for (let n = 0; n < STORED; n += PER_LOAD) {
    await t.run(async (ctx) => {
      for (const game of games.slice(n, n + PER_LOAD)) {
        await ctx.db.insert("gamePages", { game, page });
        await ctx.db.patch(game, { matchDataKey: leaguepediaGameKey(OE_GAME_1.gameId) });
      }
    });
  }
  expect(await load(gameOn(STORED))).toMatchObject({ games: 1, unplaced: [], kept: [] });
  expect(await t.run(async (ctx) => (await ctx.db.query("series").collect()).length)).toBe(STORED + 1);
}, 120_000);
