// What the coach card shows, as props: the made-up fixture feeds it until the backend does.
import type { CardFacts, CardFixture, CardSeasons, Score } from "../../parts";
import type { CardFrom } from "../../paths";
import type { RoleKey } from "../../rift";
import type { TABS } from "./words";

/** Where the card was opened: from Pick Team it can sell the coach; from Points it only compares. */
export type CoachFrom = CardFrom;

/** A team by its code, in either region: `T1`, `G2`. */
type TeamCode = string;

/** The card's tabs, in order (`words.ts`). */
export type CoachTab = (typeof TABS)[number];

/** One game of a series this week: its result, the coach lines it scored and its points. */
export interface WeekGame {
  /** Its number in the series. */
  game: number;
  result?: "W" | "L";
  lines: string[];
  points: number;
  /** Among the best games that count; a game that doesn't is in quiet ink. */
  counts: boolean;
  /** The clock, while the game is live. */
  clock?: string;
}

/** A series in This week once it has started. */
export interface PlayedSeries {
  id: string;
  day: string;
  opponent: TeamCode;
  /** The coach's team's games first. */
  score: Score;
  state: "final" | "live";
  games: WeekGame[];
  /** His points for the series won or lost, once they are in `points`. */
  result?: number;
  points: number;
}

/** A series in This week not yet started: its time, yours, and no points yet (spec/12, The coach card). */
export interface UpcomingSeries {
  id: string;
  day: string;
  opponent: TeamCode;
  state: "upcoming";
  local: string;
}

export type WeekSeries = PlayedSeries | UpcomingSeries;

export interface CoachWeek {
  week: number;
  series: WeekSeries[];
  total: number;
  /** The series line's values, held per competition (spec/05). */
  seriesWon: number;
  seriesLost: number;
}

export interface RosterRow {
  /** His card's id: `faker`. */
  id: string;
  role: RoleKey;
  name: string;
  priceM: number;
  /** None before his first game. */
  points: number | null;
  /** None before the first deadline. */
  ownedPct: number | null;
  /** In your team. */
  mine?: boolean;
}

/** Everything one opening of the card shows. A tab with no data shows its empty state. */
export interface CoachCardData extends CardFacts {
  team: TeamCode;
  week?: CoachWeek;
  fixtures?: CardFixture[];
  history?: CardSeasons;
  roster?: RosterRow[];
}
