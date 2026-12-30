// Price changes' read (spec/12, Price changes): each weekly move stored at a deadline (priceMoveStore.ts), as the
// gameweek's new prices beside the ones before. Only weekly moves count: a price set by hand or a split's first
// prices aren't moves. Once the season's first split played for real is open, a closed test's moves are left out
// (#1332): none of its prices are on sale to everyone. No stored price is deleted.
import { query } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { ownedShares } from "../gameweeks/weekStats";
import { firstPlayedSplit } from "../world/gameweekSettings";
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
    const shown = openGameweek(gameweeks, await now(ctx)) ?? gameweeks.at(-1);
    const current = shown?.number ?? 1;
    const launch = firstPlayedSplit(found.season.splits);
    const splitOf = new Map(gameweeks.map(({ number, split }) => [number, split]));
    /** During a closed test every move counts; once the split after it is open, only a move whose deadline is in it or later. */
    const counts = (deadline: number) => (shown?.split ?? launch) < launch || (splitOf.get(deadline) ?? launch) >= launch;
    const runs = await ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season)).collect();
    const prices = await priceRowsOf(ctx, season);
    const lastCounted = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season)).order("desc").first();
    const ownedOf = ownedShares(lastCounted);
    const weeks = runs
      .filter((run) => run.moved !== null && counts(run.gameweek))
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
