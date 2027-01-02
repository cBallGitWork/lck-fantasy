// What the Live page takes.
import type { Stream } from "../../fixtures/streams";
import type { Countdown, Score, SeriesRow } from "../../parts";
import type { Mark, SlotKey } from "../../rift";
import type { WorkedLine } from "../../server/games";

/** The picker: the streams, the manager's pick, and what a chip or More ▾ does. */
export interface Picker {
  streams: Stream[];
  picked: string;
  onPick: (id: string) => void;
}

/** The picker over a list of streams, once the list is read. */
export type PickerOf = (streams: Stream[]) => Picker;

interface Pick {
  id: string;
  name: string;
  team: string;
  role: SlotKey;
  mark?: Mark;
  /** His week points, the Captain ×1.5 included; unset with no game yet. */
  points?: number;
  /** The Captain's sum, written once under his figure (`17 × 1.5`): his week before the multiplier, and the multiplier. */
  sum?: { before: number; by: number };
  /** What the Captain scores times this week, for his C's hover: 2 under Double Captain (spec/04); the competition's multiplier where unset. */
  by?: number;
}

/** A player's points in a game of a live series. */
export interface SeriesGame {
  /** Null where the feed has no reading of him in it. */
  points: number | null;
  /** One of the best games that count; a dropped one is quiet, as Points'. */
  counted: boolean;
}

/** One of a player's series in the week, from his team's side: its day, the other team, then what has come of it. */
export interface PlayerSeries {
  /** `Wed 13 Jan`. */
  day: string;
  opponent: string;
  /** Still to come: its time. */
  local?: string;
  /** Over: its result, and his points in it, unset where he has none. */
  score?: Score;
  points?: number;
  /** Being played: his games in order. */
  games?: SeriesGame[];
}

/** The game he is playing now: its champion, his K/D/A, and the line that moved his points most. */
export interface PlayingGame {
  game: number;
  champion?: string;
  kda?: string;
  line?: WorkedLine;
}

/** One of your players: his week, series by series. */
export interface PanelPlayer extends Pick {
  series: PlayerSeries[];
  /** Unset for a coach, who has no champion and no K/D/A. */
  playing?: PlayingGame;
}

export interface WeekTotal {
  week: number;
  total: number;
  /** Null before anyone has scored: a dash, as Points. */
  average: number | null;
  /** The week's Highest and the id of the manager who has it: Highest › opens their team that week, as FPL's does, the number alone where they have no page (`by` null). */
  highest: { points: number; by: string | null } | null;
  notFinal: boolean;
}

export interface Panel {
  week: WeekTotal;
  /** Those in the series being played; nobody while nothing is on. */
  players: PanelPlayer[];
  rest: PanelPlayer[];
}

/** A game of the live series that is over: its winner, where it is known, and its length. */
export interface PlayedGame {
  game: number;
  winner?: string;
  clock: string;
}

/** The series in the head while it is live. */
export interface LiveBug {
  home: string;
  away: string;
  score: Score;
  /** The series' length in games, where it is known: `Best of 3`. */
  bestOf?: number;
  /** `Split 1 Week 3`. */
  stage: string;
  /** The game being played, and its clock; none between games. */
  game: number;
  clock?: string;
  played: PlayedGame[];
}

/** The next series, with a countdown to it. */
export interface NextSeries {
  /** Its page's id. */
  id: string;
  /** The week it is in, by its number in the season: the stage names it, and it may be the one after your week's. */
  week: number;
  home: string;
  away: string;
  /** `Sun 17 Jan`. */
  day: string;
  local: string;
  bestOf?: number;
  countdown: Countdown;
  /** That day's other series; `today` where that day is this one. */
  also: SeriesRow[];
  today: boolean;
}

export interface LiveNowProps {
  account: string;
  bug: LiveBug;
  /** Null before the manager's first deadline: No points yet in its place (#1059). */
  panel: Panel | null;
  picker: Picker;
}

export type LiveDownProps = LiveNowProps;

export interface LiveIdleProps {
  account: string;
  /** `Split 1 Week 3`: the next series' week, or your own once there is none. */
  stage: string;
  /** None once the season's last is over. */
  next?: NextSeries;
  /** The week's last two played, the latest first. */
  last: SeriesRow[];
  /** As LiveNowProps'. */
  panel: Panel | null;
  picker: Picker;
}
