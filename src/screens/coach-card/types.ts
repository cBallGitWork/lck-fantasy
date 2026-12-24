// What the coach card shows, as props: the made-up fixture feeds it until the backend does.
import type { Score, StripNext, StripPast } from "../../parts";
import type { CardFrom } from "../../paths";
import type { RoleKey } from "../../rift";
import type { TABS } from "./words";

/** Where the card was opened: from Pick Team it can transfer the coach out; from Points, or any other page, it only compares. */
export type CoachFrom = CardFrom;

/** A team by its code, in either region: `T1`, `G2`. */
type TeamCode = string;

/** The card's tabs, in order (`words.ts`). */
export type CoachTab = (typeof TABS)[number];

/** A place among the coaches, written 1st, 2nd, 3rd; none before he has the figure. */
export type Rank = number | null;

interface CoachHead {
  /** His card's id, his team's code: `t1`. */
  id: string;
  team: TeamCode;
  name: string;
  /** None on the server, which holds no hangul or legal name. */
  hangul?: string;
  /** The head coach's legal name. */
  legal?: string;
}

interface CoachMeta {
  priceM: number;
  /** The last price move, in m. */
  moveM: number;
  /** None before his team's first series. */
  form: number | null;
  formRank: Rank;
  /** None before the first deadline. */
  ownedPct: number | null;
  ownedRank: Rank;
  /** The gameweek's transfers in and out, once the game is live; none before (spec/12-pages.md:301-302). */
  transfers?: { in: number; out: number };
}

/** The season's points and their rank among the coaches. */
export interface CoachSeason {
  /** None before his team's first game. */
  points: number | null;
  rank: Rank;
  of: number;
  games: number;
  lines: SeasonLine[];
}

/** A coach line's season: how many times, and the points it scored. A series line has no per game. */
export interface SeasonLine {
  name: string;
  total: number;
  /** None where the server keeps no points by line. */
  points: number | null;
  series?: boolean;
}

/** One game of a series this week: its result, the coach lines it scored and its points. */
interface WeekGame {
  result?: "W" | "L";
  lines: string[];
  points: number;
  /** Among the best games that count; a game that doesn't is struck through. */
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

export interface FixtureRow {
  id: string;
  week: number;
  day: string;
  opponent: TeamCode;
  /** `Bo3`, where the league page lists it. */
  format?: string;
  local: string;
}

export interface HistoryRow {
  id: string;
  week: number;
  day: string;
  opponent: TeamCode;
  score: Score;
  games: number;
  /** None where no price is stored for the week. */
  priceM: number | null;
  /** His points, so far while `live`. */
  points: number;
  /** Being played: History shows it, tagged Live, though the strip shows it too (spec/12, The coach card). */
  live?: boolean;
}

export interface PastSeason {
  season: string;
  games: number;
  points: number;
}

export interface CoachHistory {
  competition: string;
  rows: HistoryRow[];
  past: PastSeason[];
}

export interface RosterRow {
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
export interface CoachCardData {
  head: CoachHead;
  meta: CoachMeta;
  season: CoachSeason;
  past: StripPast[];
  next: StripNext[];
  week?: CoachWeek;
  fixtures?: FixtureRow[];
  history?: CoachHistory;
  roster?: RosterRow[];
  /** The news line, written by an admin, as on the player card. */
  news?: string;
}
