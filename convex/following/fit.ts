// Which cheer lines fit the receiver's week, and filling a line with the receiver's own numbers
// (spec/14-following.md, Lines). What each trigger means is Craig's answer on issue #90:
// the week read is the receiver's last final gameweek, and every number is the competition's data
// (`LineSettings`).
import { count } from "../../shared/figures";
import { formatMoney } from "../../shared/money";
import { sum } from "../../shared/sum";
import type { Id } from "../_generated/dataModel";
import { isOneOf, PLACEHOLDER_PATTERN, PLACEHOLDERS, placeholdersIn, type Placeholder, type CheerKind, type CheerLine, type Trigger } from "./lines";

export interface LineSettings {
  /** A Captain on this many or fewer for the week, after the multiplier, blanked: 2. */
  blankPoints: number;
  /** The dearest starter on this many or fewer flopped: 2. */
  flopPoints: number;
  /** A Captain scoring this many or more in one series is a big Captain: 20 (spec/14, The feed). */
  bigCaptainPoints: number;
}

export interface WeekPlayer {
  name: string;
  /** In won. */
  price: number;
  /** The week's points, after any multiplier. */
  points: number;
}

export const SCORE_BANDS = ["high", "low", "middle"] as const;
type ScoreBand = (typeof SCORE_BANDS)[number];

/** The receiver's last final gameweek, as the lines read it. */
export interface ReceiverWeek {
  points: number;
  /** Where the week's score sits in the gameweek's global scores (`scoreBand`). */
  band: ScoreBand;
  /** Points taken off for extra transfers, as a positive number: 6 for one hit (spec/03). */
  hits: number;
  transfers: number;
  /** Overall rank's move this gameweek: up is positive. */
  rankMove: number;
  buffPlayed: boolean;
  /** The gameweek's global average, for a wasted buff. */
  globalAverage: number;
  /** The Captain's week points and best single series, both after the multiplier. */
  captain: { name: string; points: number; bestSeries: number } | null;
  starters: readonly WeekPlayer[];
  benchPoints: number;
}

/** A private league a line can name. */
export interface NamedLeague {
  id: Id<"leagues">;
  name: string;
}

/** The private leagues the receiver tops or props up: those shared with the sender. */
export interface LeagueStanding {
  topOf: NamedLeague[];
  bottomOf: NamedLeague[];
}

export interface Receiver {
  team: string;
  /** The sign the receiver's region writes money with, as its competition holds it: `€` in the LEC. */
  currency: string;
  /** Null before the receiver's first gameweek is final: only any-week lines show then. */
  week: ReceiverWeek | null;
  leagues: LeagueStanding;
}

/** The gameweek's cut-offs: the lowest score in the top `share` of every score, and the highest in the bottom `share`. */
export function bandCuts(allScores: readonly number[], share: number): { high: number; low: number } {
  const sorted = [...allScores].sort((a, b) => b - a);
  const size = Math.max(1, Math.ceil(sorted.length * share));
  const high = sorted[size - 1];
  const low = sorted[sorted.length - size];
  if (high === undefined || low === undefined) throw new Error("No scores for the gameweek.");
  return { high, low };
}

/** Where a score sits in the gameweek: one level with a cut-off counts in its band. */
export function scoreBand(points: number, { high, low }: { high: number; low: number }): ScoreBand {
  if (points >= high) return "high";
  return points <= low ? "low" : "middle";
}

/** The dearest starter, when they scored the flop's points or fewer. */
function flop(week: ReceiverWeek, settings: LineSettings): WeekPlayer | undefined {
  const dearest = Math.max(...week.starters.map((player) => player.price));
  return week.starters.find((player) => player.price === dearest && player.points <= settings.flopPoints);
}

function fitsTrigger(trigger: Trigger, receiver: Receiver, settings: LineSettings): boolean {
  const week = receiver.week;
  if (trigger === "any") return true;
  if (!week) return false;
  switch (trigger) {
    case "top_of_league":
      return receiver.leagues.topOf.length > 0;
    case "bottom_of_league":
      return receiver.leagues.bottomOf.length > 0;
    case "captain_blank":
      return week.captain !== null && week.captain.points <= settings.blankPoints;
    case "captain_big":
      return week.captain !== null && week.captain.bestSeries >= settings.bigCaptainPoints;
    case "took_hits":
      return week.hits > 0;
    case "rank_up":
      return week.rankMove > 0;
    case "rank_down":
      return week.rankMove < 0;
    case "bench_outscored_starters":
      return week.benchPoints > sum(week.starters.map((player) => player.points));
    case "no_transfer":
      return week.transfers === 0;
    case "buff_played":
      return week.buffPlayed && week.points >= week.globalAverage;
    case "buff_wasted":
      return week.buffPlayed && week.points < week.globalAverage;
    case "price_flop":
      return flop(week, settings) !== undefined;
    case "high_score":
      return week.band === "high";
    case "low_score":
      return week.band === "low";
  }
}

/** A placeholder's value for this receiver and line, or undefined when the week has none. */
function placeholderValue(
  placeholder: Placeholder,
  line: CheerLine,
  receiver: Receiver,
  settings: LineSettings,
): string | undefined {
  const week = receiver.week;
  switch (placeholder) {
    case "team":
      return receiver.team;
    case "league":
      return namedLeague(line, receiver)?.name;
    case "captainPts":
      return week?.captain ? String(week.captain.points) : undefined;
    case "captain":
      return week?.captain?.name;
    case "hits":
      return week && week.hits > 0 ? String(week.hits) : undefined;
    case "move":
      return week && week.rankMove !== 0 ? count(Math.abs(week.rankMove)) : undefined;
    case "bench":
      return week ? String(week.benchPoints) : undefined;
    case "price": {
      const player = week && flop(week, settings);
      return player ? formatMoney(player.price, receiver.currency).toUpperCase() : undefined;
    }
    case "points":
      return week ? String(week.points) : undefined;
    case "player": {
      // A player in the receiver's squad: their top scorer of the week.
      const best = week ? [...week.starters].sort((a, b) => b.points - a.points)[0] : undefined;
      return best?.name;
    }
  }
}

/** The private league a line's `{league}` names for this receiver: the first they top or prop up, by its trigger. */
export function namedLeague(line: CheerLine, receiver: Receiver): NamedLeague | undefined {
  return (line.trigger === "bottom_of_league" ? receiver.leagues.bottomOf : receiver.leagues.topOf)[0];
}

/** A line with the receiver's numbers in, or undefined when one of its placeholders has no value. A placeholder in
 *  `kept` must have a value but stays as written, for a stored cheer to fill in when it is read (`NAMES_FILLED_ON_READ`). */
export function fillLine(line: CheerLine, receiver: Receiver, settings: LineSettings, kept: readonly Placeholder[] = []): string | undefined {
  let missing = false;
  const text = line.text.replace(PLACEHOLDER_PATTERN, (written, name: string) => {
    const value = isOneOf(PLACEHOLDERS, name) ? placeholderValue(name, line, receiver, settings) : undefined;
    if (value === undefined) missing = true;
    return value !== undefined && isOneOf(kept, name) ? written : (value ?? "");
  });
  return missing ? undefined : text;
}

interface FittingLine {
  line: CheerLine;
  text: string;
}

/** The approved lines of `kind` that fit the receiver's week, filled in; each keeps its weight. */
export function linesThatFit(
  lines: readonly CheerLine[],
  kind: CheerKind,
  receiver: Receiver,
  settings: LineSettings,
): FittingLine[] {
  return lines.flatMap((line) => {
    if (!line.approved || line.kind !== kind || !fitsTrigger(line.trigger, receiver, settings)) return [];
    const text = fillLine(line, receiver, settings);
    return text === undefined ? [] : [{ line, text }];
  });
}

/** The names a stored cheer keeps as placeholders and fills in when read, so a team or league renamed since, an admin's
 *  reset of an offensive one too, reads as it is now (spec/09, Team names; spec/08; #1228). */
export const NAMES_FILLED_ON_READ = ["team", "league"] as const satisfies readonly Placeholder[];
type NameFilledOnRead = (typeof NAMES_FILLED_ON_READ)[number];

const namesIn = (text: string) => placeholdersIn(text).filter((name) => isOneOf(NAMES_FILLED_ON_READ, name));

/** A stored cheer's text with its names in as they are now. Undefined when a name has no value, and for a cheer stored
 *  before it kept its names (its line's `template` names one, `stored` holds none): its text may hold one since reset. */
export function fillNames(stored: string, template: string, names: Partial<Record<NameFilledOnRead, string>>): string | undefined {
  if (namesIn(template).length > 0 && namesIn(stored).length === 0) return undefined;
  let missing = false;
  const text = stored.replace(PLACEHOLDER_PATTERN, (written, name: string) => {
    if (!isOneOf(NAMES_FILLED_ON_READ, name)) return written;
    const value = names[name];
    if (value === undefined) missing = true;
    return value ?? "";
  });
  return missing ? undefined : text;
}
