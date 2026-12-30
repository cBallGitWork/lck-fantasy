// A gameweek's market (#1205): the picks on sale in it at their prices, kept as one row a gameweek in
// `markets`, written in the step that writes `prices`, so a page reads one row and never the season's price history.
import type { Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import type { Prices } from "../squads/budget";
import type { Roster } from "../squads/squad";
import { academyOf, onSaleRows, pickOfPrice, pricedPickKey, pricedPickOf, priceRowsOf } from "./season";

/** A season's market for `gameweek`: the picks on sale (`onSaleRows`) as its prices and its roster, so
 *  only its split's prices count, never an earlier split's (spec/02, Price moves; #1237): a held pick
 *  with none sells at what was paid. And its academy players on sale, by `pickKey` (spec/02). */
export async function marketAt(ctx: QueryCtx, season: Id<"seasons">, gameweek: number): Promise<{ prices: Prices; roster: Roster; academy: ReadonlySet<string> }> {
  const stored = await marketRow(ctx, season, gameweek);
  if (stored === null) console.error(`Gameweek ${gameweek} has no stored market, so the season's price history is read: run world/markets:storeAllMarkets.`);
  const onSale = stored === null ? [...onSaleRows(await priceRowsOf(ctx, season), await gameweeksOf(ctx, season), gameweek)] : stored.picks.map((pick) => [pricedPickKey(pick), pick] as const);
  return {
    prices: new Map(onSale.map(([key, row]) => [key, row.won])),
    roster: new Map(onSale.map(([key, row]) => [key, pickOfPrice(row)])),
    academy: new Set(onSale.flatMap(([key, row]) => (row.academy === true ? [key] : []))),
  };
}

/** A gameweek's stored market; null for one stored before `markets` was, until `storeMarkets` has run for it. */
const marketRow = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("markets").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();

/** Each stored gameweek's market from `from` on written again from the season's price rows, in the step
 *  that changed them: a season's load, a deadline's price move, an admin's player move. */
export async function storeMarkets(ctx: MutationCtx, season: Id<"seasons">, from = 1) {
  const rows = await priceRowsOf(ctx, season);
  const gameweeks = await gameweeksOf(ctx, season);
  for (const { number } of gameweeks.filter((one) => one.number >= from)) {
    const market = { season, gameweek: number, picks: [...onSaleRows(rows, gameweeks, number).values()].map((row) => ({ ...pricedPickOf(pickOfPrice(row)), won: row.won, ...academyOf(row) })) };
    const held = await marketRow(ctx, season, number);
    if (held === null) await ctx.db.insert("markets", market);
    else if (JSON.stringify(held.picks) !== JSON.stringify(market.picks)) await ctx.db.replace(held._id, market);
  }
}

/** Every stored season's markets written, run once a deployment: `npx convex run world/markets:storeAllMarkets`.
 *  Till then a gameweek with none is read from the season's price rows. */
export const storeAllMarkets = internalMutation({
  args: {},
  handler: async (ctx) => {
    for (const { _id } of await ctx.db.query("seasons").collect()) await storeMarkets(ctx, _id);
  },
});
