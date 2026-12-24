// The Series page's line, `You 31 · Average 24` (spec/12-pages.md, Series page; Craig, 27 and 28
// Nov 2026, #484): your points from one series beside the average manager's.
import { sum } from "../../shared/sum";
import { autoSubs } from "../squads/autoSubs";
import { allPicks, pickKey, type Pick, type Squad } from "../squads/squad";
import { average, flooredAverage } from "./weekAverage";

/** A manager's gameweek, as the line reads it. */
export interface SeriesManager {
  squad: Squad;
  /** Bench Boost is played this gameweek: the bench's points count too. */
  benchBoost: boolean;
  /** Each pick who played at least one game this gameweek, by `pickKey`: read once the subs are made. */
  played: ReadonlySet<string>;
}

/** `you` is null for someone signed out or with no team: the line shows the Average alone. */
export interface SeriesLine {
  you: number | null;
  average: number;
}

/** His points from the series: each pick who scores for him, with no multiplier, neither a Captain's
 *  nor a buff's, so it adds up from the page. Under Bench Boost the bench scores too; otherwise a sub
 *  counts once the gameweek's subs are made, at its end. `points` is each pick's points from this
 *  series by `pickKey`, provisional while it is live; one with none scores 0. */
export function seriesYou(manager: SeriesManager, points: ReadonlyMap<string, number>, subsMade: boolean): number {
  const { squad } = manager;
  const scoring: Pick[] = manager.benchBoost
    ? allPicks(squad)
    : (subsMade ? autoSubs(squad, manager.played).lineup : squad.starters).map((one) => one.pick);
  return sum(scoring.map((pick) => points.get(pickKey(pick)) ?? 0));
}

/** The line's Average from the gameweek's stored figures (weekFigures.ts), which come to the same as every
 *  manager's `seriesYou`: each pick's points from the series for each of the `managers` he counts for. Null with nobody scoring. */
export const seriesAverage = (points: ReadonlyMap<string, number>, { managers, picks }: { managers: number; picks: readonly { key: string; counting: number }[] }): number | null =>
  average(sum(picks.map(({ key, counting }) => (points.get(key) ?? 0) * counting)), managers);

/** A manager's points from the series (`seriesYou`), with the first gameweek his team scores. */
export interface SeriesPoints {
  /** The first gameweek his team scores (spec/09, Joining late). */
  firstGameweek: number;
  points: number;
}

/** The line for `you` (null with no team), the average over every manager whose team scores in
 *  `gameweek`, 0 for one with nobody in the series; a late joiner yet to score is left out. The
 *  average rounds down: 14.6 is 14. With nobody scoring it is 0. Each manager's points come from
 *  `seriesYou`, read a page at a time, so the line itself sees numbers only. */
export function seriesLine(you: number | null, managers: readonly SeriesPoints[], gameweek: number): SeriesLine {
  const scoring = managers.filter((manager) => manager.firstGameweek <= gameweek);
  return { you, average: flooredAverage(scoring.map((manager) => manager.points)) };
}
