// A player's or coach's card off the server (#891): his row in Stats' season, his series, his team's series to
// come and this week's games, in the shapes both cards share. Pure, so it is tested without a deployment.
import type { SeasonSchedule } from "../../convex/gameweeks/seasonSchedule";
import type { PickSeriesPoints, SeasonStats, StatsPick } from "../../convex/gameweeks/weekStats";
import { pickKey, type Pick } from "../../convex/squads/squad";
import { kdaText, type Kda } from "../fixtures/games";
import { REGION_SEASON, SEASON_DATA } from "../../shared/region";
import { COACH_LINES, COACH_SERIES_LINES, momentIn, PLAYER_LINES, sum, wonToM, type Score, type SeasonLine } from "../parts";
import { RIFT_SLOT_OF, type PersonRole } from "../rift";
import { rowsOf } from "../screens/lck-hub/server";
import { seriesAt, type ShownGame, type ShownPick, type ShownSeries, type ShownWeek } from "./liveWeek";
import { pageId, splitName, type ServerWeek } from "./week";

/** The games of a series that count, as the season's data holds it (spec/05). */
export const BEST_GAMES = SEASON_DATA.settings.scoring.series.bestGames;

/** The pick an address names: a player by his handle, `faker`; a coach by his team's code, `t1`. A card's address is
 *  for one or the other; Compare's (`coach` left out) for either, a player first. */
export function pickAt(stats: SeasonStats, id: string, coach?: boolean): StatsPick | undefined {
  if (coach === undefined) return pickAt(stats, id, false) ?? pickAt(stats, id, true);
  return stats.picks.find((pick) => (pick.role === "coach") === coach && pageId(pick) === id);
}

/** Whether a pick's card finds him, as `pickAt` does: never with no season stored (#1280). */
export const cardFinds = (stats: SeasonStats | null) => (pick: Pick) => stats !== null && pickAt(stats, pageId(pick), pick.role === "coach") !== undefined;

/** A pick's season over the weeks stored: his points, games, series and a coach's series won, and each line's count
 *  and points; the points none while a week of his is stored without them. */
interface PickSeason {
  points: number;
  games: number;
  series: number;
  seriesWon: number;
  lines: Record<string, number>;
  linePoints: Record<string, number> | null;
}

const NO_SEASON: PickSeason = { points: 0, games: 0, series: 0, seriesWon: 0, lines: {}, linePoints: {} };

/** Two records of figures by line, added. */
function addLines(to: Record<string, number>, more: Readonly<Record<string, number>>): Record<string, number> {
  for (const [line, figure] of Object.entries(more)) to[line] = (to[line] ?? 0) + figure;
  return to;
}

function seasonsOf(stats: SeasonStats): Map<string, PickSeason> {
  const seasons = new Map<string, PickSeason>();
  for (const { key, points, games, series, seriesWon, lines, linePoints } of stats.weeks.flatMap((week) => week.picks)) {
    const season = seasons.get(key) ?? { ...NO_SEASON, lines: {}, linePoints: {} };
    seasons.set(key, {
      points: season.points + points,
      games: season.games + games,
      series: season.series + series,
      seriesWon: season.seriesWon + (seriesWon ?? 0),
      lines: addLines(season.lines, lines),
      linePoints: season.linePoints === null || linePoints === undefined ? null : addLines(season.linePoints, linePoints),
    });
  }
  return seasons;
}

/** His place among `field` by a figure, the highest first, those level sharing it; none where he has none yet. */
export function placeAmong<T>(field: readonly T[], him: T, figure: (one: T) => number | null): number | null {
  const his = figure(him);
  if (his === null) return null;
  return 1 + field.filter((one) => (figure(one) ?? Number.NEGATIVE_INFINITY) > his).length;
}

/** The share held as a whole per cent, as Stats shows it; none before the first deadline. */
const ownedPctOf = (pick: StatsPick) => (pick.owned === null ? null : Math.round(pick.owned * 100));

/** What both cards' heads show, ranked among his role, coaches among coaches. A figure is none before his first series. */
export interface CardHead {
  name: string;
  team: string;
  role: PersonRole;
  /** None for one never priced (#1201). */
  priceM: number | null;
  moveM: number;
  ownedPct: number | null;
  ownedPlace: number | null;
  season: { points: number | null; place: number | null; field: number } & Omit<PickSeason, "points">;
}

/** Reads any pick's head off the season, counted once. */
export function headsOf(stats: SeasonStats): (pick: StatsPick) => CardHead {
  const seasons = seasonsOf(stats);
  const played = (one: StatsPick) => (seasons.get(pickKey(one))?.series ?? 0) > 0;
  const points = (one: StatsPick) => (played(one) ? seasons.get(pickKey(one))!.points : null);
  return (pick) => {
    const season = seasons.get(pickKey(pick)) ?? NO_SEASON;
    const field = stats.picks.filter((one) => one.role === pick.role);
    return {
      name: pick.name,
      team: pick.teamId,
      role: RIFT_SLOT_OF[pick.role],
      priceM: wonToM(pick.won),
      moveM: wonToM(pick.move),
      ownedPct: ownedPctOf(pick),
      ownedPlace: placeAmong(field, pick, ownedPctOf),
      season: { ...season, points: points(pick), place: placeAmong(field, pick, points), field: field.length },
    };
  };
}

/** The series line's values, held per competition (spec/05). */
export const { coachSeriesWin, coachSeriesLoss } = SEASON_DATA.settings.scoring.series;

/** His season by scoring line, as his card and Compare list it: each line's count over every game, its points over
 *  those that counted, none while a week of his is stored without them (#1021); a coach's series lines' points are
 *  their count by their value. */
export function seasonLinesOf({ role, season: { lines, linePoints, series, seriesWon } }: CardHead): SeasonLine[] {
  const counted = Object.entries(role === "coach" ? COACH_LINES : PLAYER_LINES).map(([key, line]) => ({ line, total: lines[key] ?? 0, points: linePoints === null ? null : (linePoints[key] ?? 0) }));
  if (role !== "coach") return counted;
  const lost = series - seriesWon;
  return [
    ...counted,
    { line: COACH_SERIES_LINES.seriesWon, total: seriesWon, points: seriesWon * coachSeriesWin, series: true },
    { line: COACH_SERIES_LINES.seriesLost, total: lost, points: lost * coachSeriesLoss, series: true },
  ];
}

export const headOf = (stats: SeasonStats, pick: StatsPick): CardHead => headsOf(stats)(pick);

/** Everyone's head by the id every page uses, as Pick Team and Transfers show their figures; nobody with no season stored. */
export function headsById(stats: SeasonStats | null): ReadonlyMap<string, CardHead> {
  if (stats === null) return new Map();
  const head = headsOf(stats);
  return new Map(stats.picks.map((pick) => [pageId(pick), head(pick)]));
}

/** His team's other players, each with his price, season points and owned; none who has left (#1157). */
export function teammatesOf(stats: SeasonStats, team: string) {
  const seasons = seasonsOf(stats);
  return stats.picks
    .filter((pick): pick is StatsPick & { won: number } => pick.teamId === team && pick.role !== "coach" && pick.left !== true && pick.won !== null)
    .map((pick) => {
      const season = seasons.get(pickKey(pick));
      return { key: pickKey(pick), id: pageId(pick), role: RIFT_SLOT_OF[pick.role], name: pick.name, priceM: wonToM(pick.won), points: season && season.games > 0 ? season.points : null, ownedPct: ownedPctOf(pick) };
    });
}

/** A series as a card's strip, History and This week date it, in `zone`: `Wed`, `7:45am`. */
const dayOf = (at: number, zone: string) => momentIn(at, zone, { time: false });

/** A series' score with `team`'s games first. */
const scoreFor = (teams: readonly string[], score: readonly [number, number], team: string): Score => (teams[0] === team ? [score[0], score[1]] : [score[1], score[0]]);

/** His team in a gameweek: the one he played it for, where he has moved since or left after it; none for one who has
 *  left, as his last team's series aren't his (#1200). A signing never priced (`won` null) hasn't left: his team's
 *  series are his (#1279). */
const teamIn = (pick: StatsPick, gameweek: number): string | undefined =>
  pick.playedFor?.find((one) => one.gameweek === gameweek)?.team ?? (pick.left === true && pick.won !== null ? undefined : pick.teamId);

/** His price in a gameweek: the one it held, where it has moved since. */
const wonIn = (pick: StatsPick, gameweek: number) => pick.pricedFor?.find((one) => one.gameweek === gameweek)?.won ?? pick.won;

/** Which side of a started series he is on: the team he played it for, else his team that week where it is theirs; none where he
 *  has no part in it. */
function sideOf(one: ShownSeries, pick: StatsPick, gameweek: number): { team: string; his: ShownPick | undefined } | null {
  const key = pickKey(pick);
  const his = one.picks.find((held) => held.key === key);
  const team = his?.team ?? teamIn(pick, gameweek);
  return team !== undefined && one.teams.includes(team) ? { team, his } : null;
}

const otherOf = (teams: readonly string[], team: string) => teams.find((code) => code !== team)!;

/** A series he has played, or his team played without him, as the strip and History show it. */
export interface PlayedRow {
  id: string;
  week: number;
  day: string;
  opponent: string;
  score: Score;
  /** His games in it; a coach's are his team's, none in a forfeit. */
  games: number;
  priceM: number | null;
  points: number;
  /** A player's kills, deaths and assists over his games, `9/3/14`; none for a coach, a series he didn't play or one
   *  stored before they were kept (#1021). */
  kda?: string;
  /** Being played. */
  live?: boolean;
}

/** Kills, deaths and assists added over some games or series, as History shows them. */
const kdaOver = (each: readonly Kda[]): string => kdaText([sum(each.map((one) => one[0])), sum(each.map((one) => one[1])), sum(each.map((one) => one[2]))]);

/** A stored series' K/D/A as three numbers; none, said, when the row holds any other count. */
function storedKda(one: PickSeriesPoints, pick: StatsPick): Kda | undefined {
  if (one.kda === undefined) return undefined;
  const [kills, deaths, assists, ...more] = one.kda;
  if (kills !== undefined && deaths !== undefined && assists !== undefined && more.length === 0) return [kills, deaths, assists];
  console.error(`Series ${one.series} is stored for ${pickKey(pick)} with a K/D/A of ${one.kda.length} numbers.`);
  return undefined;
}

/** Each series stored for him (`seasonSeries`), oldest first, then this week's not yet stored, his points so far at
 *  that week's price, tagged live only while it is played. A coach's games are the series', but a forfeit's: he
 *  started none of it, as there was none to start. */
export function playedRowsOf(
  { stored, schedule, week, pick, coach }: { stored: readonly PickSeriesPoints[]; schedule: SeasonSchedule; week: ShownWeek | undefined; pick: StatsPick; coach: boolean },
  zone: string,
): PlayedRow[] {
  const scores = new Map(schedule.series.map((one) => [one.id, one]));
  const rows = stored.flatMap((one): PlayedRow[] => {
    const listed = scores.get(one.series);
    if (listed?.score == null) {
      console.error(`Series ${one.series} is stored for ${pickKey(pick)} with no score on the schedule.`);
      return [];
    }
    const team = listed.teams.find((code) => code !== one.opponent)!;
    const score = scoreFor(listed.teams, listed.score, team);
    const kda = storedKda(one, pick);
    return [{ id: one.series, week: one.gameweek, day: dayOf(one.startedAt, zone), opponent: one.opponent, score, games: coach ? (one.started ? sum(score) : 0) : one.champions.length, priceM: wonToM(one.won), points: one.points, ...(kda && { kda: kdaOver([kda]) }) }];
  });
  const open = (week?.series ?? []).flatMap((one): PlayedRow[] => {
    const side = sideOf(one, pick, schedule.gameweek);
    if (side === null || rows.some((row) => row.id === one.id)) return [];
    const { team, his } = side;
    const score = scoreFor(one.teams, one.score, team);
    const forfeit = his?.games.length === 0;
    const kdas = (his?.games ?? []).flatMap((game) => (game.player ? [game.player.kda] : []));
    return [{
      id: one.id, week: schedule.gameweek, day: dayOf(one.startedAt, zone), opponent: otherOf(one.teams, team), score,
      games: coach && !forfeit ? sum(score) : (his?.games.length ?? 0), priceM: wonToM(wonIn(pick, schedule.gameweek)), points: his?.points ?? 0, ...(kdas.length > 0 && { kda: kdaOver(kdas) }), ...(one.state === "live" && { live: true }),
    }];
  });
  return [...rows, ...open];
}

/** A series his team has still to play, from now. */
export interface ComingRow {
  id: string;
  week: number;
  day: string;
  opponent: string;
  /** Where the league page lists it. */
  bestOf?: number;
  local: string;
}

/** His team's series to come, in order of start: each week's, his team that week's. One past its listed start stays
 *  until this week has it being played or over, so it is here or among those played, never both. */
export function comingRowsOf({ schedule, week, pick, now }: { schedule: SeasonSchedule; week: ShownWeek | undefined; pick: StatsPick; now: number }, zone: string): ComingRow[] {
  const toCome = ({ teams, startsAt }: { teams: [string, string]; startsAt: number }) => {
    const shown = week && seriesAt(week, teams, startsAt);
    return shown === undefined ? startsAt > now : !("score" in shown);
  };
  return rowsOf(schedule).flatMap((row) => {
    const team = teamIn(pick, row.gameweek);
    if (team === undefined || !row.teams.includes(team) || row.score !== null || !toCome(row)) return [];
    const { id, gameweek, startsAt, teams, bestOf } = row;
    return [{ id, week: gameweek, day: dayOf(startsAt, zone), opponent: otherOf(teams, team), local: momentIn(startsAt, zone, { day: false }), ...(bestOf !== undefined && { bestOf }) }];
  });
}

/** History's head: the split being played and its year, `Split 1 2027`. */
export const historyTitle = (schedule: SeasonSchedule) => `${splitName(schedule.split)} ${REGION_SEASON.year}`;

/** The last 3 and the next 3, as the strip shows them (spec/12, Front). */
export const STRIP = 3;

/** A series this week, his team's, as This week shows it: played or being played, with his games, or to come. */
export type WeekRow =
  | { id: string; day: string; opponent: string; state: "final" | "live"; score: Score; pick: ShownPick | undefined }
  | { id: string; day: string; opponent: string; state: "upcoming"; local: string };

/** `gameweek`'s series of his team's that week, and any he played for another, in order, and his points in them. */
export function weekRowsOf(week: ShownWeek, gameweek: number, pick: StatsPick, zone: string): { rows: WeekRow[]; total: number } {
  const team = teamIn(pick, gameweek);
  const played = week.series.flatMap((one) => {
    const side = sideOf(one, pick, gameweek);
    return side === null ? [] : [{ at: one.startedAt, row: { id: one.id, day: dayOf(one.startedAt, zone), opponent: otherOf(one.teams, side.team), state: one.state === "live" ? ("live" as const) : ("final" as const), score: scoreFor(one.teams, one.score, side.team), pick: side.his } }];
  });
  const toCome = week.toCome.flatMap((one) =>
    team !== undefined && one.teams.includes(team) ? [{ at: one.startsAt, row: { id: one.id, day: dayOf(one.startsAt, zone), opponent: otherOf(one.teams, team), state: "upcoming" as const, local: momentIn(one.startsAt, zone, { day: false }) } }] : [],
  );
  const rows = [...played, ...toCome].sort((a, b) => a.at - b.at).map((one) => one.row);
  return { rows, total: sum(played.map((one) => one.row.pick?.points ?? 0)) };
}

/** The keys of the manager's nine; none signed out or with no team. */
export const heldKeys = (mine: ServerWeek | null): ReadonlySet<string> => new Set(mine?.sells.map((held) => pickKey(held as Pick)));

/** Where he is in the manager's open week: in the nine or not, and in the starting five. */
export function placeIn(mine: ServerWeek | null, pick: Pick): { mine: boolean; starter: boolean } {
  const key = pickKey(pick);
  return { mine: heldKeys(mine).has(key), starter: mine?.squad.starters.some((starter) => pickKey(starter.pick as Pick) === key) ?? false };
}

/** A game's result once over, none while played or before its winner is known. */
export const outcomeOf = (game: ShownGame): "W" | "L" | undefined => (game.live || game.won === null || game.won === undefined ? undefined : game.won ? "W" : "L");
