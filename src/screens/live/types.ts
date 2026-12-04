// What the Live page takes. The fixture feeds it until the backend does (#33, #34, #36).
import type { Stream } from "../../fixtures/streams";
import type { TeamCode } from "../../fixtures/week3";
import type { Score } from "../../parts";
import type { IconKey, Mark } from "../../rift";

/** The picker: the streams, the manager's pick, and what a chip or More ▾ does. */
export interface Picker {
  streams: Stream[];
  picked: string;
  onPick: (id: string) => void;
}

interface Pick {
  id: string;
  name: string;
  team: TeamCode;
  role: IconKey;
  mark?: Mark;
  /** His week points, the Captain ×1.5 included. */
  points: number;
}

/** One of your players in the panel's series: this series' games beneath his name. */
export interface PanelPlayer extends Pick {
  /** Each game's points; null where the feed has no reading of it. */
  games: (number | null)[];
  /** The last game is the live one. */
  liveGame?: boolean;
  /** The live game's K/D/A. */
  kda?: string;
  /** A coach's points for the series won. */
  won?: number;
}

/** The rest of your week: one row each. */
export type RestPlayer = Pick;

export interface WeekTotal {
  total: number;
  average: number;
  highest: number;
  /** The id of the manager with the week's Highest: Highest › opens his Points, as FPL's does. */
  highestBy: string;
  notFinal: boolean;
}

export interface PointsPanelData {
  week: WeekTotal;
  /** The series the panel's players are in; the scorebug carries its score. */
  series: { home: TeamCode; away: TeamCode };
  players: PanelPlayer[];
  rest: RestPlayer[];
}

interface Bug {
  home: TeamCode;
  away: TeamCode;
  score: Score;
  format: string;
  /** `Split 1 Week 3`. */
  stage: string;
}

/** The scorebug while live: the game being played. */
export interface LiveBug extends Bug {
  game: number;
}

/** The scorebug with nothing live: the last series, final. */
export interface FinalBug extends Bug {
  day: string;
}

/** The next series on the idle stage, with a countdown to it. */
export interface NextSeries {
  home: TeamCode;
  away: TeamCode;
  day: string;
  stage: string;
  format: string;
  local: string;
  countdown: { hours: number; minutes: number };
}

export interface LiveNowProps {
  bug: LiveBug;
  panel: PointsPanelData;
  picker: Picker;
}

export type LiveDownProps = LiveNowProps;

export interface LiveIdleProps {
  next: NextSeries;
  last: FinalBug;
  panel: PointsPanelData;
  picker: Picker;
}
