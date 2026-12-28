// Overall tiers (spec/08-leagues.md, Overall tiers): a manager's rank on the whole Overall season
// table, against the competition's percentile cut-offs, as a LoL ranked tier, Iron to Challenger.
import type { TableRow } from "./tables";

/** The ten tiers, best first. */
export const TIER_NAMES = ["challenger", "grandmaster", "master", "diamond", "emerald", "platinum", "gold", "silver", "bronze", "iron"] as const;
export type TierName = (typeof TIER_NAMES)[number];

/** I is the top division, IV the bottom. Master, Grandmaster and Challenger have none. */
export type Division = 1 | 2 | 3 | 4;

/** One line of the competition's cut-off table: a rank in the top `topPercent`% of Overall, and
 *  below every better line, is in this tier and division. */
export interface TierCutoff {
  tier: TierName;
  division: Division | null;
  topPercent: number;
  /** The line holds ranks 1 to this many however few play, so a small field still has a Challenger. */
  atLeast?: number;
}

/** A tier a rank gives: every one but Unranked. */
export interface RankedTier {
  tier: TierName;
  division: Division | null;
}

export type Tier = { tier: "unranked" } | RankedTier;

/** Percentages are held to hundredths (0.02%), so a rank is compared in whole basis points and a
 *  rank exactly on a cut-off can't fall either side by float error. */
const BASIS_POINTS = 10_000;

/** The last rank each line holds, best line first: its share of the field, or its `atLeast` where that
 *  is more, and never short of the line above it. A line too thin for one manager holds none. */
function lastRanks(cutoffs: readonly TierCutoff[], managers: number): number[] {
  let held = 0;
  return cutoffs.map(({ topPercent, atLeast = 0 }) => {
    const share = Math.floor((Math.round(topPercent * 100) * managers) / BASIS_POINTS);
    held = Math.min(managers, Math.max(held, share, atLeast));
    return held;
  });
}

/** Cut-offs run best first, each wider than the last, and the last takes everyone (100%). */
function checkCutoffs(cutoffs: readonly TierCutoff[]): void {
  cutoffs.forEach((cutoff, i) => {
    const before = cutoffs[i - 1];
    if (before !== undefined && cutoff.topPercent <= before.topPercent) {
      throw new Error(`Tier cut-offs must widen: ${cutoff.tier} ${cutoff.topPercent}% is not past ${before.topPercent}%.`);
    }
  });
  if (cutoffs[cutoffs.length - 1]?.topPercent !== 100) throw new Error("The last tier cut-off must be 100%.");
}

/** The line a rank falls under, the last rank it holds, and the last rank of the lines above it (0 with nobody above). */
function lineFor(rank: number, managers: number, cutoffs: readonly TierCutoff[]): { line: TierCutoff; lastRank: number; lastAbove: number } {
  checkCutoffs(cutoffs);
  if (!Number.isInteger(rank) || rank < 1 || rank > managers) throw new Error(`Rank ${rank} is not on a table of ${managers}.`);
  const held = lastRanks(cutoffs, managers);
  const index = held.findIndex((last) => rank <= last);
  const line = cutoffs[index];
  const lastRank = held[index];
  if (line === undefined || lastRank === undefined) throw new Error(`No tier cut-off holds rank ${rank} of ${managers}.`);
  return { line, lastRank, lastAbove: held[index - 1] ?? 0 };
}

/** A manager's tier from their rank on the whole Overall season table of `managers` ranked
 *  managers. `rank` is null for a manager with no tier yet (`hasTier`), which is Unranked. */
export function overallTier(rank: number | null, managers: number, cutoffs: readonly TierCutoff[]): Tier {
  return rank === null ? { tier: "unranked" } : rankedTier(rank, managers, cutoffs);
}

function rankedTier(rank: number, managers: number, cutoffs: readonly TierCutoff[]): RankedTier {
  const { line } = lineFor(rank, managers, cutoffs);
  return { tier: line.tier, division: line.division };
}

/** Whether a manager has a tier yet: not until their first gameweek is final, so nobody before
 *  gameweek 1 is, and a late joiner not until theirs is (Craig, 28 Nov and 8 Dec 2026). Their place on
 *  the tables shows before it (Craig, 23 Dec 2026). Example: join in week 5 and stay Unranked until
 *  week 5 is final. `lastFinal` is the latest final gameweek, null before any is. */
export function hasTier(firstGameweek: number, lastFinal: number | null): boolean {
  return lastFinal !== null && firstGameweek <= lastFinal;
}

/** Points across a tier line: to pass the manager at the line above, or of room over the
 *  manager just under one's own line. `tier` is where the move lands. */
interface TierGap {
  points: number;
  tier: Tier;
}

/** Both gaps, shown at every tier (spec/08, Points; Craig, 27 Nov 2026). */
export interface TierGaps {
  promote: TierGap | null;
  demote: TierGap | null;
}

/** spec/08, Points: the points to promote and the room before demotion, each the gap now to the
 *  nearest manager across the line, so only ≈ while others still score. Null where there is no
 *  line: Challenger, or the top tier this field can reach, has none above; the last tier none below. */
export function tierGaps(table: readonly Pick<TableRow, "entryId" | "rank" | "total">[], entryId: string, cutoffs: readonly TierCutoff[]): TierGaps {
  const own = table.find((row) => row.entryId === entryId);
  if (own === undefined) throw new Error(`${entryId} is not in the Overall table.`);
  const { above, below } = gapRanks(own.rank, table.length, cutoffs);
  const at = (rank: number | null) => (rank === null ? undefined : table.find((row) => row.rank === rank));
  return gapsAt(own, at(above), at(below), table.length, cutoffs);
}

/** The two ranks a manager's tier gaps measure to, on an Overall table of `managers` with no shared rank: the last of
 *  the line above theirs, and the first under their own; null where there is no such line. */
export function gapRanks(rank: number, managers: number, cutoffs: readonly TierCutoff[]): { above: number | null; below: number | null } {
  const { lastRank, lastAbove } = lineFor(rank, managers, cutoffs);
  return { above: lastAbove === 0 ? null : lastAbove, below: lastRank < managers ? lastRank + 1 : null };
}

/** `tierGaps` from the manager's own row and the rows at their `gapRanks`, so a table of thousands is read three rows. */
export function gapsAt(own: Pick<TableRow, "total">, above: Pick<TableRow, "rank" | "total"> | undefined, below: Pick<TableRow, "rank" | "total"> | undefined, managers: number, cutoffs: readonly TierCutoff[]): TierGaps {
  const tierOf = (row: Pick<TableRow, "rank">) => overallTier(row.rank, managers, cutoffs);
  return {
    promote: above === undefined ? null : { points: above.total - own.total, tier: tierOf(above) },
    demote: below === undefined ? null : { points: own.total - below.total, tier: tierOf(below) },
  };
}


/** What the season keeps of each manager when it ends: their final rank and tier on the whole
 *  Overall season table (spec/08; the profile's History tab lists them per season), stored by seasonFinishes.ts. */
export function finalTiers(
  table: readonly TableRow[],
  cutoffs: readonly TierCutoff[],
): { entryId: string; rank: number; tier: RankedTier }[] {
  return table.map((row) => ({ entryId: row.entryId, rank: row.rank, tier: rankedTier(row.rank, table.length, cutoffs) }));
}
