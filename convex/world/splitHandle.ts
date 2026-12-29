// The handle a player's picks hold in a split (spec/11, Final: a player is known by his id, and,
// renamed, keeps his picks, price and points; #1192). He keeps the handle he was first stored under
// (convex/feeds/load.ts), but a later split's prices, written from Leaguepedia's current name, may
// name him by his new one.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf, type SplitWeek } from "../gameweeks/gameweek";

/** The player handles a season prices in `split`, of its `gameweeks`, as each split starts from a
 *  fresh set of prices (spec/02, Price moves). */
export async function splitHandles(ctx: QueryCtx, season: Id<"seasons">, gameweeks: readonly SplitWeek[], split: number): Promise<Set<string>> {
  const inSplit = gameweeks.flatMap((gameweek) => (gameweek.split === split ? [gameweek.number] : []));
  if (inSplit.length === 0) return new Set();
  const rows = await ctx.db
    .query("prices")
    .withIndex("by_season", (q) => q.eq("season", season).gte("fromGameweek", Math.min(...inSplit)).lte("fromGameweek", Math.max(...inSplit)))
    .collect();
  return new Set(rows.flatMap(({ handle }) => (handle === undefined ? [] : [handle])));
}

/** `splitHandles` for the split being played at `at`: its latest gameweek whose deadline has passed,
 *  else its first. */
export async function splitHandlesAt(ctx: QueryCtx, season: Id<"seasons">, at: number): Promise<Set<string>> {
  const gameweeks = (await gameweeksOf(ctx, season)).sort((a, b) => a.number - b.number);
  const current = gameweeks.filter((gameweek) => deadlinePassed(gameweek.deadline, at)).at(-1) ?? gameweeks[0];
  return current === undefined ? new Set() : splitHandles(ctx, season, gameweeks, current.split);
}

/** The handle a stored player's picks hold in a split that prices `priced`: his own; but renamed to
 *  `name`, a name the split prices in place of his own and no other stored player holds, that name. */
export async function splitHandle(ctx: QueryCtx, player: Doc<"players">, name: string, priced: ReadonlySet<string>): Promise<string> {
  if (name === player.handle || priced.has(player.handle) || !priced.has(name)) return player.handle;
  const holders = await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", name)).collect();
  return holders.some((one) => one._id !== player._id) ? player.handle : name;
}
