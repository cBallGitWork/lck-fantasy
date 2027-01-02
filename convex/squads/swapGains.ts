// What each of a gameweek's transfers gained, the one sum behind a profile's Pts gained (spec/12, Manager profile) and
// the feed's swaps (spec/14, The feed).
import type { Transfer } from "./budget";
import { pickKey, type Pick, type ScoringPick } from "./squad";

/**
 * Each transfer's gain, in the order made: the pick in's points less the pick out's, before any Captain's multiplier.
 * One bought that week is worth only what reached the score, so nothing on the bench or sold again before the deadline;
 * an auto-sub counts. One sold is worth his points in full. `lineup` is who scores, after auto-subs or the buff's;
 * `points` the gameweek's so far, by `pickKey`.
 */
export function swapGains(transfers: readonly Transfer[], lineup: readonly ScoringPick[], points: ReadonlyMap<string, number>): number[] {
  const bought = new Set(transfers.map((one) => pickKey(one.in)));
  const counting = new Set(lineup.map((one) => pickKey(one.pick)));
  const worth = (pick: Pick) => {
    const key = pickKey(pick);
    return bought.has(key) && !counting.has(key) ? 0 : (points.get(key) ?? 0);
  };
  return transfers.map((one) => worth(one.in) - worth(one.out));
}
