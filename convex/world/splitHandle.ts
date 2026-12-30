// The handle a player's picks hold in a split (spec/11, Final: a player is known by his id, and,
// renamed, keeps his picks, price and points; #1192). He keeps the handle he was first stored under
// (convex/feeds/load.ts), but a later split's prices, written from Leaguepedia's current name, may
// name him by his new one.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf, type SplitWeek } from "../gameweeks/gameweek";
import { playerKey } from "../squads/squad";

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

/** Each renamed player's old `pickKey` to the one a split that prices `priced` holds him by, as `splitHandle` names
 *  him, so his weeks under his old handle read as his new name's (spec/11, Final: renamed, he keeps his points, shown
 *  under the new name; #1241): Peyz's Split 1 weeks are Payz's once Split 2 prices him as Payz. */
export async function renamedKeys(ctx: QueryCtx, priced: ReadonlySet<string>): Promise<Map<string, string>> {
  const renamed = await ctx.db.query("players").withIndex("by_name", (q) => q.gt("name", "")).collect();
  const keys = new Map<string, string>();
  for (const player of renamed) {
    const handle = await splitHandle(ctx, player, player.name!, priced);
    if (handle !== player.handle) keys.set(playerKey(player.handle), playerKey(handle));
  }
  return keys;
}

/** `renamedKeys` for the split `gameweek` is in; none for a gameweek not stored. */
export async function renamedKeysAt(ctx: QueryCtx, season: Id<"seasons">, gameweeks: readonly SplitWeek[], gameweek: number): Promise<Map<string, string>> {
  const split = gameweeks.find((one) => one.number === gameweek)?.split;
  return split === undefined ? new Map() : renamedKeys(ctx, await splitHandles(ctx, season, gameweeks, split));
}

/** `key` as `renamed` (`renamedKeys`) holds him now. */
export const keyNow = (renamed: ReadonlyMap<string, string>, key: string): string => renamed.get(key) ?? key;
