// A gameweek's figures over every manager (convex/gameweeks/weekFigures.ts) as Points, Live and the Series page
// show them: the Average, the Highest and each pick's effective ownership.
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { perfectScore } from "../../convex/gameweeks/perfectScore";
import type { PerfectRules, WeekFigures } from "../../convex/gameweeks/weekFigures";
import { REGION_SEASON } from "../../shared/region";

export type { PerfectRules, WeekFigures };

/** The week's figures; null before its deadline's are in, undefined while loading or with no `week` to ask for. */
export const useWeekFigures = (week: { gameweek: number } | null | undefined): WeekFigures | null | undefined =>
  useQuery(api.gameweeks.weekFigures.weekFigures, week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip");

/** What the week's Perfect score is worked out on; null before its figures are in, undefined while loading or with no `week`. */
export const usePerfectRules = (week: { gameweek: number } | null | undefined): PerfectRules | null | undefined =>
  useQuery(api.gameweeks.weekFigures.perfectRules, week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip");

/** The Perfect score on the week's points as they stand, live ones in, as the total is, so no total passes it (#1066);
 *  the stored one before anyone has played, or with no rules to work it out on. */
export function perfectNow(figures: WeekFigures | null, rules: PerfectRules | null, points: ReadonlyMap<string, number>): number | null {
  const stored = figures?.perfect ?? null;
  return rules === null || points.size === 0 ? stored : perfectScore(rules.roster, points, rules.squad, rules.captainMultiplier);
}

/** The Average and the Highest beside a week's total; the Highest is `by` whoever's team opens from it, null for one since gone. */
export const headFigures = (figures: WeekFigures | null) => ({
  average: figures?.average ?? null,
  highest: figures?.highest ? { points: figures.highest.points, by: figures.highest.team?.entry ?? null } : null,
});

/** Each pick's effective ownership by `pickKey`, 0 for one nobody has counting; null with no figures yet. */
export function ownershipIn(figures: WeekFigures | null): ((key: string) => number) | null {
  if (figures === null) return null;
  const owned = new Map(figures.picks.map(({ key, effectiveOwnership }) => [key, effectiveOwnership]));
  return (key) => owned.get(key) ?? 0;
}

/** `0.405` as the pages' whole per cent, 41. */
export const wholePct = (share: number) => Math.round(share * 100);
