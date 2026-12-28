// A manager's gameweek, scored by the game's own code (spec/01, 04, 05, 06): each pick's games, his
// series' best games, auto-subs or the buff's line-up, the multipliers, and his hits. The season
// check (convex/admin/seasonCheck.ts) re-derives the same week by other code and compares.
import { scoreCoachGame, scorePlayerGame, total, type CoachTable, type PlayerGameStats, type PlayerTable, type TeamGameStats } from "../scoring/game";
import { coachSeriesPoints, playerSeriesPoints, type SeriesRules } from "../scoring/series";
import { buffLineup, type BuffLineup, type PlayedBuff } from "../squads/buffs";
import { captainsOf, lineupPoints, type Armband } from "../squads/carry";
import { pickKey, pickKeysOf, playerKey, type Squad } from "../squads/squad";
import { sum } from "../../shared/sum";
import type { Doc } from "../_generated/dataModel";

/** One series a pick played in the gameweek: a player's games, or the coach's team's and whether it
 *  won the series, null while nobody has. */
export type PickSeries =
  | { games: PlayerGameStats[] }
  | { games: TeamGameStats[]; wonSeries: boolean | null };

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

/** A week's score with what its Captains brought in, the multiplier included: the tie chain's second
 *  step (spec/08, Tables). Faker's 10 as Captain counts 15; under Double Captain both count, Chovy's 8
 *  and Faker's 10 making 36. A Captain who played no game brings 0. */
interface CaptainedWeekScore extends WeekScore {
  captainPoints: number;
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

/** A gameweek's games scored, by `pickKey`: each pick's points in each game he played, his
 *  gameweek's points, and who played. */
export interface PickWeekPoints {
  gamePoints: Map<string, number[]>;
  weekPoints: Map<string, number>;
  played: Set<string>;
}

/** Each pick's games in a gameweek scored, once for every manager's week scored on them. */
export function pickWeekPoints(games: WeekGames, rules: ScoringRules): PickWeekPoints {
  const gamePoints = new Map<string, number[]>();
  const weekPoints = new Map<string, number>();
  for (const [key, series] of games) {
    const scored = series.map((one) => pickSeriesPoints(one, rules));
    gamePoints.set(key, scored.flatMap((one) => one.games));
    weekPoints.set(key, sum(scored.map((one) => one.points)));
  }
  const played = new Set([...games].filter(([, series]) => series.length > 0).map(([key]) => key));
  return { gamePoints, weekPoints, played };
}

/** A manager's week scored from its own games, each pick's game points with it (`scoreLineup`). */
export function scoreWeek(week: ManagerWeek, games: WeekGames, rules: ScoringRules, subsMade: boolean): CaptainedWeekScore {
  const scored = pickWeekPoints(games, rules);
  return { ...scoreLineup(week, scored, rules, subsMade), gamePoints: scored.gamePoints };
}

/** Who counts in a manager's week and who is multiplied, on his line-up after auto-subs or the buff's: until
 *  `subsMade`, once the gameweek is final (spec/10), each starter stands. */
export const weekLineup = (week: ManagerWeek, played: ReadonlySet<string>, rules: ScoringRules, subsMade: boolean): BuffLineup =>
  buffLineup(week.buff, week.squad, week.armband, subsMade ? played : pickKeysOf(week.squad), rules.captainMultiplier);

/** A manager's week scored on its line-up (`weekLineup`), the multiplied slots multiplied. The points may be the whole gameweek's: only his squad's picks are looked up. */
export function scoreLineup(week: ManagerWeek, { weekPoints, played }: Pick<PickWeekPoints, "weekPoints" | "played">, rules: ScoringRules, subsMade: boolean): Omit<CaptainedWeekScore, "gamePoints"> {
  const { lineup, multipliers } = weekLineup(week, played, rules, subsMade);
  const scored = lineupPoints(lineup, weekPoints, multipliers);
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
    // Remake and Limitless score nothing themselves.
    freeTransfers: 0,
    limitless: 0,
  }[week.buff?.effect ?? "none"];
  const captains = new Set(captainsOf(week.armband).map(playerKey));
  return {
    total: sum(scored.map((one) => one.points)) - week.hits * rules.hitPoints,
    captainShare: extra(playerKey(week.armband.captain)),
    buffShare,
    captainPoints: sum(scored.filter((one) => captains.has(pickKey(one.pick))).map((one) => one.points)),
  };
}
