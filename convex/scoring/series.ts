// A series' points from its games' (spec/05-scoring.md, How it works; The coach).
import { sum } from "../../shared/sum";

export interface SeriesRules {
  /** How many of a series' games score: the best 2 (spec/05). */
  bestGames: number;
  /** The coach's points for the series won, and for it lost (−1, so a coach can go below 0). */
  coachSeriesWin: number;
  coachSeriesLoss: number;
}

/** The games of a series that score, by index: its best, the earlier of two that tie. */
export function bestGames(gamePoints: readonly number[], { bestGames: count }: Pick<SeriesRules, "bestGames">): Set<number> {
  const best = gamePoints.map((points, index) => ({ points, index })).sort((a, b) => b.points - a.points);
  return new Set(best.slice(0, count).map((game) => game.index));
}

/** A player's series: the sum of his best games. One who played fewer scores what he played. */
export function playerSeriesPoints(gamePoints: number[], rules: SeriesRules): number {
  const best = bestGames(gamePoints, rules);
  return sum(gamePoints.filter((_, index) => best.has(index)));
}

/** The coach's series: its best games, plus the win or loss points once it is won. */
export function coachSeriesPoints(gamePoints: number[], wonSeries: boolean | null, rules: SeriesRules): number {
  return playerSeriesPoints(gamePoints, rules) + coachResultPoints(wonSeries, rules);
}

/** A coach's points for a series won or lost; none while it is level. */
export const coachResultPoints = (wonSeries: boolean | null, rules: SeriesRules): number =>
  wonSeries === null ? 0 : wonSeries ? rules.coachSeriesWin : rules.coachSeriesLoss;
