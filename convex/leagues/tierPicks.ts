// Overall's Captains and buffs by tier (spec/08-leagues.md, The Leagues page): at a gameweek's
// deadline, each tier's most picked Captain and most played buff, each a share of every manager who
// held the tier then.
import { tiePrice, type Prices } from "../squads/budget";
import { pickKey, type Pick } from "../squads/squad";
import { TIER_NAMES, type TierName } from "./tiers";

/** The panel shows from gameweek 2: everyone is Unranked until gameweek 1 is final, so at its
 *  deadline nobody holds a tier (Craig, 28 Nov 2026). */
export const TIER_PICKS_FROM_GAMEWEEK = 2;

/** One manager at a gameweek's deadline: the tier they held, their Captains (two under Double
 *  Captain, each counted once) and the buff they played, by name. */
export interface DeadlinePicks {
  tier: TierName | "unranked";
  captains: Pick[];
  buff: string | null;
}

/** A tier's row: its most picked Captain and its most played buff, each with its share of the
 *  tier's managers in whole per cent; null where nobody in the tier picked one. */
export interface TierPicksRow {
  tier: TierName;
  managers: number;
  captain: { pick: Pick; share: number } | null;
  buff: { name: string; share: number } | null;
}

/** The ten rows, Challenger to Iron. A tier nobody held still has its row, with neither. Unranked
 *  managers count in no tier. A tie goes to the most expensive Captain at `prices` (`tiePrice`), then the first
 *  by name; a buff tie to the first by name, as it has no price. */
export function tierPicks(managers: readonly DeadlinePicks[], prices: Prices): TierPicksRow[] {
  return TIER_NAMES.map((tier) => {
    const held = managers.filter((manager) => manager.tier === tier);
    const share = (count: number) => Math.round((count * 100) / held.length);

    const captains = tally(held.flatMap((manager) => manager.captains), pickKey);
    const captain = top(captains, (a, b) => tiePrice(b, prices) - tiePrice(a, prices) || byName(a.id, b.id));
    const buffs = tally(held.flatMap((manager) => (manager.buff === null ? [] : [manager.buff])), (name) => name);
    const buff = top(buffs, byName);
    return {
      tier,
      managers: held.length,
      captain: captain && { pick: captain.item, share: share(captain.count) },
      buff: buff && { name: buff.item, share: share(buff.count) },
    };
  });
}

const byName = (a: string, b: string) => a.localeCompare(b, "en");

/** Each distinct item by `key`, with how many times it came. */
function tally<T>(items: readonly T[], key: (item: T) => string): { item: T; count: number }[] {
  const counts = new Map<string, { item: T; count: number }>();
  for (const item of items) {
    const held = counts.get(key(item));
    counts.set(key(item), { item, count: (held?.count ?? 0) + 1 });
  }
  return [...counts.values()];
}

/** The most counted, a tie broken by `order`; null with none. */
export function top<T>(counted: { item: T; count: number }[], order: (a: T, b: T) => number): { item: T; count: number } | null {
  return [...counted].sort((a, b) => b.count - a.count || order(a.item, b.item))[0] ?? null;
}
