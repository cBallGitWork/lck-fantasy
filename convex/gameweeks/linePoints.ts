// Each Stats line's points from a pick's games that counted (#1021): what the player card, the coach card and Compare
// show beside each line's count (spec/12, the player card and Compare), stored with the gameweek's counts.
import { scoreCoachGame, scorePlayerGame, total, type CoachLine, type PlayerLine } from "../scoring/game";
import { bestGames } from "../scoring/series";
import type { PickSeries, ScoringRules } from "./weekPoints";

/** Each Stats line's line in the scoring table, so its points are read off the game's score. */
const PLAYER_SCORED: Record<string, PlayerLine> = {
  kills: "kills", deaths: "deaths", assists: "assists", gd15: "goldLeadAt", soloKills: "soloKill", firstBlood: "firstBlood", deathless: "deathless", quadra: "multikill", steals: "steal",
};
const COACH_SCORED: Record<string, CoachLine> = { firstTower: "firstTower", drakes: "mostDrakes", barons: "mostBarons", elders: "mostElders", quickWins: "quickWin" };

/** A game's score by Stats' line. */
const byStatsLine = <L extends string>(points: Record<L, number>, scored: Record<string, L>): Record<string, number> =>
  Object.fromEntries(Object.entries(scored).map(([line, scoredAs]) => [line, points[scoredAs]]));

/** A series' games that counted, each game's points by Stats' line: its best games, as its points count them (spec/05;
 *  approved/coach-card/, What binds 7: Total counts every game, Pts only those that counted). A coach's series win or
 *  loss is no line here. */
function countedLinePoints(one: PickSeries, rules: ScoringRules): Record<string, number>[] {
  const games =
    "wonSeries" in one
      ? one.games.map((game) => byStatsLine(scoreCoachGame(game, rules.coach), COACH_SCORED))
      : one.games.map((game) => byStatsLine(scorePlayerGame(game, rules.player), PLAYER_SCORED));
  const counted = bestGames(games.map(total), rules.series);
  return games.filter((_, index) => counted.has(index));
}

/** Each line's points over a pick's series, a line with none left out. */
export function linePointsOf(series: readonly PickSeries[], rules: ScoringRules): Record<string, number> {
  const points: Record<string, number> = {};
  for (const [line, scored] of series.flatMap((one) => countedLinePoints(one, rules)).flatMap(Object.entries<number>)) if (scored !== 0) points[line] = (points[line] ?? 0) + scored;
  return points;
}
