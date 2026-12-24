// A gameweek's figures over every manager (convex/gameweeks/weekFigures.ts) as Points, Live and the Series page
// show them: the Average, the Highest and each pick's effective ownership.
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { WeekFigures } from "../../convex/gameweeks/weekFigures";
import { REGION_SEASON } from "../../shared/region";

export type { WeekFigures };

/** The week's figures; null before its deadline's are in, undefined while loading or with no `week` to ask for. */
export const useWeekFigures = (week: { gameweek: number } | null | undefined): WeekFigures | null | undefined =>
  useQuery(api.gameweeks.weekFigures.weekFigures, week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip");

/** The Average and the Highest beside a week's total. The Highest opens nobody's team yet: a manager's
 *  profile still runs on made-up managers, so a real one's has no page. */
export const headFigures = (figures: WeekFigures | null) => ({
  average: figures?.average ?? null,
  highest: figures?.highest ? { points: figures.highest.points, by: null } : null,
});

/** Each pick's effective ownership by `pickKey`, 0 for one nobody has counting; null with no figures yet. */
export function ownershipIn(figures: WeekFigures | null): ((key: string) => number) | null {
  if (figures === null) return null;
  const owned = new Map(figures.picks.map(({ key, effectiveOwnership }) => [key, effectiveOwnership]));
  return (key) => owned.get(key) ?? 0;
}

/** `0.405` as the pages' whole per cent, 41. */
export const wholePct = (share: number) => Math.round(share * 100);
