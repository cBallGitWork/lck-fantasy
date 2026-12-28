// Test fixtures for the leagues: spec/08's starting tier cut-offs as they stand (14 Nov 2026), for
// tests only. The live values are the season's settings (`tierCutoffs` in data/lck/season-2027.json);
// tierPicksStore.test.ts checks the stored season's equal these. Also a table's gameweek row.
import type { EntryGameweek } from "./tables";
import type { Division, TierCutoff, TierName } from "./tiers";

/** An entry's gameweek as a table reads it: no transfers, Captain points or team value unless given. */
export function entryWeek(gameweek: number, points: number, rest: Partial<Omit<EntryGameweek, "gameweek" | "points">> = {}): EntryGameweek {
  return { gameweek, points, transfers: 0, captainPoints: 0, teamValue: 0, ...rest };
}

const divisions = (tier: TierName, tops: [number, number, number, number]): TierCutoff[] =>
  tops.map((topPercent, i) => ({ tier, division: (i + 1) as Division, topPercent }));

/** Top % of Overall, best first (spec/08, Overall tiers). */
export const SPEC_TIER_CUTOFFS: TierCutoff[] = [
  { tier: "challenger", division: null, topPercent: 0.02, atLeast: 1 },
  { tier: "grandmaster", division: null, topPercent: 0.06, atLeast: 3 },
  { tier: "master", division: null, topPercent: 0.7, atLeast: 5 },
  ...divisions("diamond", [1.5, 2.4, 3.3, 4.4]),
  ...divisions("emerald", [6.9, 9.6, 13, 16]),
  ...divisions("platinum", [20, 24, 29, 34]),
  ...divisions("gold", [39, 45, 51, 58]),
  ...divisions("silver", [62, 68, 73, 80]),
  ...divisions("bronze", [83, 87, 91, 96]),
  ...divisions("iron", [97, 98, 99, 100]),
];

/** The same cut-offs by share alone, no tier with a least size: a test's two managers fall in different tiers by how many they are ranked among. */
export const SHARES_ALONE: TierCutoff[] = SPEC_TIER_CUTOFFS.map(({ tier, division, topPercent }) => ({ tier, division, topPercent }));
