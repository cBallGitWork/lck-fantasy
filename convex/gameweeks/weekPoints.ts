// A manager's gameweek, scored by the game's own code (spec/01, 04, 05, 06): each pick's games, his
// series' best games, auto-subs or the buff's line-up, the multipliers, and his hits. The season
// check (convex/admin/seasonCheck.ts) re-derives the same week by other code and compares.
import { scoreCoachGame, scorePlayerGame, total, type CoachTable, type PlayerGameStats, type PlayerTable, type TeamGameStats } from "../scoring/game";
import { coachSeriesPoints, playerSeriesPoints, type SeriesRules } from "../scoring/series";
import { buffLineup, type PlayedBuff } from "../squads/buffs";
import { captainsOf, lineupPoints, type Armband } from "../squads/carry";
import { pickKey, playerKey, type Squad } from "../squads/squad";
import { sum } from "../../shared/sum";
import type { Doc } from "../_generated/dataModel";

/** One series a pick played in the gameweek: a player's games, or the coach's team's and whether it
 *  won the series. */
export type PickSeries =
  | { games: PlayerGameStats[] }
  | { games: TeamGameStats[]; wonSeries: boolean };

/** Each pick's series this gameweek, by `pickKey`; a pick with none played no game. */
export type WeekGames = ReadonlyMap<string, readonly PickSeries[]>;

/** The competition's scoring data. */
export interface ScoringRules {
  player: PlayerTable;
  coach: CoachTable;
  series: SeriesRules;
  captainMultiplier: number;
  /** What a paid transfer costs (spec/03). */
  hitPoints: number;
}

/** A manager's gameweek, as he left it at the deadline. */
export interface ManagerWeek {
  /** Who it is, for an alert: his team name. */
  manager: string;
  gameweek: number;
  squad: Squad;
  armband: Armband;
  buff: PlayedBuff | null;
  /** Transfers he paid for. */
  hits: number;
}

/** A manager's gameweek points, and the parts the season check compares (Craig, 19 Nov 2026, #401). */
export interface WeekScore {
  total: number;
  /** Each pick's points in each game he played, in order, by `pickKey`. */
  gamePoints: Map<string, number[]>;
  /** What the armband adds to the Captain's points. */
  captainShare: number;
  /** What the buff adds: the bench's points under Bench Boost, the second Captain's under Double
   *  Captain, and the coach's multiplied extra under Coach Diff. */
  buffShare: number;
}

/** A season's settings as the scoring reads them: its scoring table, the Captain's multiplier and a hit. */
export function scoringRulesOf(settings: Pick<Doc<"seasons">["settings"], "scoring" | "carryMultiplier" | "transfers">): ScoringRules {
  return { ...settings.scoring, captainMultiplier: settings.carryMultiplier, hitPoints: settings.transfers.hitPoints };
}

/** A pick's points from one series: each game's, in order, and the series' (its best games, and a
 *  coach's win or loss points). */
export function pickSeriesPoints(one: PickSeries, rules: ScoringRules): { games: number[]; points: number } {
  if ("wonSeries" in one) {
    const games = one.games.map((game) => total(scoreCoachGame(game, rules.coach)));
    return { games, points: coachSeriesPoints(games, one.wonSeries, rules.series) };
  }
  const games = one.games.map((game) => total(scorePlayerGame(game, rules.player)));
  return { games, points: playerSeriesPoints(games, rules.series) };
}

/** Each pick's points in each game he played, and his gameweek's points, by `pickKey`. */
export function pickWeekPoints(games: WeekGames, rules: ScoringRules): { gamePoints: Map<string, number[]>; weekPoints: Map<string, number> } {
  const gamePoints = new Map<string, number[]>();
  const weekPoints = new Map<string, number>();
  for (const [key, series] of games) {
    const scored = series.map((one) => pickSeriesPoints(one, rules));
    gamePoints.set(key, scored.flatMap((one) => one.games));
    weekPoints.set(key, sum(scored.map((one) => one.points)));
  }
  return { gamePoints, weekPoints };
}

/** A week's scoring line-up, after auto-subs or the buff's, each slot with its points, the
 *  multiplied ones multiplied; and each pick's game and week points. */
function scoredLineup(week: ManagerWeek, games: WeekGames, rules: ScoringRules) {
  const { gamePoints, weekPoints } = pickWeekPoints(games, rules);
  const played = new Set([...games].filter(([, series]) => series.length > 0).map(([key]) => key));
  const { lineup, multipliers } = buffLineup(week.buff, week.squad, week.armband, played, rules.captainMultiplier);
  return { gamePoints, weekPoints, scored: lineupPoints(lineup, weekPoints, multipliers) };
}

export function scoreWeek(week: ManagerWeek, games: WeekGames, rules: ScoringRules): WeekScore {
  const { gamePoints, weekPoints, scored } = scoredLineup(week, games, rules);
  const extra = (key: string) => {
    const slot = scored.find((one) => pickKey(one.pick) === key);
    return slot === undefined ? 0 : slot.points - (weekPoints.get(key) ?? 0);
  };
  const benchPoints = sum(scored.filter((one) => one.slot === "bench").map((one) => one.points));
  const coach = week.squad.starters.find((starter) => starter.slot === "coach");
  const buffShare = {
    none: 0,
    benchBoost: benchPoints,
    doubleCaptain: week.armband.secondCaptain === undefined ? 0 : extra(playerKey(week.armband.secondCaptain)),
    coachMultiplier: coach === undefined ? 0 : extra(pickKey(coach.pick)),
  }[week.buff?.effect ?? "none"];
  return {
    total: sum(scored.map((one) => one.points)) - week.hits * rules.hitPoints,
    gamePoints,
    captainShare: extra(playerKey(week.armband.captain)),
    buffShare,
  };
}

/** What the week's Captains brought in, the multiplier included: the tie chain's second step (spec/08,
 *  Tables). Faker's 10 as Captain counts 20; under Double Captain both count, Chovy's 8 and Faker's 10
 *  making 36. A Captain who played no game brings 0. */
export function captainPoints(week: ManagerWeek, games: WeekGames, rules: ScoringRules): number {
  const captains = new Set(captainsOf(week.armband).map(playerKey));
  return sum(scoredLineup(week, games, rules).scored.filter((one) => captains.has(pickKey(one.pick))).map((one) => one.points));
}
