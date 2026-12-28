// Price changes' read (spec/12, Price changes): each weekly move stored at a deadline (priceMoveStore.ts), as the
// gameweek's new prices beside the ones before. Only weekly moves count: a price set by hand or a split's first
// prices aren't moves.
import { query } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { ownedShares } from "../gameweeks/weekStats";
import { findSeason, isWeeklyMove, latestRows, pickName, pickOfPrice, pricedPickKey, priceRowsOf, seasonArgs } from "../world/season";
import type { Pick } from "./squad";

/** One pick's weekly move, in won, under the name screens show; owned as Stats shows it, the share at the last
 *  deadline counted, null before the first. */
export type PriceChange = Pick & { name: string; was: number; now: number; owned: number | null };

/** A gameweek's new prices, set as the deadline before it passed (`at`, ms since the epoch). */
export interface PriceChangeWeek {
  gameweek: number;
  at: number;
  changes: PriceChange[];
}

export interface PriceChanges {
  /** The open gameweek, or the last once every deadline has passed: the week shown before the first move. */
  current: number;
  /** Each gameweek a weekly move set prices for, in order; one whose move moved nobody lists none. */
  weeks: PriceChangeWeek[];
}

/** The season's weekly price moves, the same for everyone, signed in or not; null for a season not stored. */
export const priceChanges = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<PriceChanges | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const season = found.season._id;
    const gameweeks = await gameweeksOf(ctx, season);
    const current = (openGameweek(gameweeks, await now(ctx)) ?? gameweeks.at(-1))?.number ?? 1;
    const runs = await ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season)).collect();
    const prices = await priceRowsOf(ctx, season);
    const lastCounted = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season)).order("desc").first();
    const ownedOf = ownedShares(lastCounted);
    const weeks = runs
      .filter((run) => run.moved !== null)
      .sort((a, b) => a.gameweek - b.gameweek)
      .map(async ({ gameweek, at }): Promise<PriceChangeWeek> => {
        const before = latestRows(prices, gameweek);
        const moved = prices.flatMap((row) => {
          const was = row.fromGameweek === gameweek + 1 && isWeeklyMove(row) ? before.get(pricedPickKey(row)) : undefined;
          return was === undefined ? [] : [{ row, was: was.won }];
        });
        const changes = moved.map(async ({ row, was }) => {
          const pick = pickOfPrice(row);
          return { ...pick, name: await pickName(ctx, args, pick), was, now: row.won, owned: ownedOf(pricedPickKey(row)) };
        });
        return { gameweek: gameweek + 1, at, changes: await Promise.all(changes) };
      });
    return { current, weeks: await Promise.all(weeks) };
  },
});
