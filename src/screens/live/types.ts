// What the Live page takes.
import type { Stream } from "../../fixtures/streams";
import type { Countdown, Score } from "../../parts";
import type { Mark, SlotKey } from "../../rift";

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

/** One of a player's series in the week, from his team's side: its day, the other team, and the result once it is played. */
export interface WeekSeries {
  day: string;
  opponent: string;
  score?: Score;
}

/** One of your players in the panel's series: this series' games beneath his name. */
export interface PanelPlayer extends Pick {
  /** Each game's points; null where the feed has no reading of it. */
  games: (number | null)[];
  /** The last game is the live one. */
  liveGame?: boolean;
  /** The live game's K/D/A. */
  kda?: string;
  /** A coach's points for the series' result, from the season's data: a win's (+3) or a loss's (-1). */
  result?: number;
}

/** The rest of your week: one row each, his week's series beneath his name. */
export interface RestPlayer extends Pick {
  series?: WeekSeries[];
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
  /** The series the panel's players are in; the head's scorebug names it. None before the week's first. */
  series?: { home: string; away: string };
  players: PanelPlayer[];
  rest: RestPlayer[];
}

interface Bug {
  home: string;
  away: string;
  score: Score;
  /** The series' length in games, where it is known: `Best of 3`. */
  bestOf?: number;
  /** `Split 1 Week 3`. */
  stage: string;
}

/** The scorebug while live: the game being played. */
export interface LiveBug extends Bug {
  game: number;
}

/** The scorebug with nothing live: the week's last series played. */
export interface FinalBug extends Bug {
  day: string;
  /** Its points no longer move. */
  final: boolean;
}

/** The next series on the idle stage, with a countdown to it. */
export interface NextSeries {
  home: string;
  away: string;
  day: string;
  /** Unset for one in a later gameweek. */
  stage?: string;
  /** The series' length in games, where it is known: `Best of 3`, as the head. */
  bestOf?: number;
  local: string;
  countdown: Countdown;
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
  /** None once the season's last is over. */
  next?: NextSeries;
  /** None before the week's first. */
  last?: FinalBug;
  /** As LiveNowProps'. */
  panel: Panel | null;
  picker: Picker;
}
