// Points' week Average and the average Captain's (spec/12, Points; Craig, 30 Nov 2026, #503): over
// the same managers as the Series line's Average, every team that scores that week.
import { sum } from "../../shared/sum";
import { multiplied } from "../squads/carry";

/** The average, rounded down: 61.7 is 61. With nobody to average it is 0. */
export function flooredAverage(points: readonly number[]): number {
  return average(sum(points), points.length) ?? 0;
}

/** `total` over `count`, rounded down; null with nobody to average. */
export function average(total: number, count: number): number | null {
  return count === 0 ? null : Math.floor(total / count) + 0;
}

/** A manager's week, as the averages read it. */
export interface AveragedWeek {
  /** The first gameweek his team scores (spec/09, Joining late). */
  firstGameweek: number;
  /** His week's total after hits: 60 with a −4 hit is 56. */
  total: number;
  /** His Captain's week points before the multiplier, 0 for one with no game; under Double Captain,
   *  the first Captain's. */
  captain: number;
  /** What his Captain is multiplied by: the Captain's ×1.5, or Double Captain's ×2 (Craig, 8 Dec 2026). */
  captainMultiplier: number;
}

/** Both are null before anyone has scored, shown as a dash, not 0 (Craig, 9 Dec 2026). */
interface WeekAverages {
  average: number | null;
  /** `Captains averaged 19`: each Captain's points after his own multiplier. */
  captain: number | null;
}

/** Over every manager whose team scores in `gameweek`; a late joiner yet to score is left out, and
 *  one whose players all sat out counts as 0. Both round down. `played`: a game of the week has
 *  been played; until one has, or with no manager scoring, nobody has scored. */
export function weekAverages(managers: readonly AveragedWeek[], gameweek: number, played: boolean): WeekAverages {
  const scoring = managers.filter((manager) => manager.firstGameweek <= gameweek);
  if (!played || scoring.length === 0) return { average: null, captain: null };
  return {
    average: flooredAverage(scoring.map((manager) => manager.total)),
    captain: flooredAverage(scoring.map((manager) => multiplied(manager.captain, manager.captainMultiplier))),
  };
}
