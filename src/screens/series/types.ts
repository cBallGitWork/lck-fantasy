// What the Series page is fed (docs/design/approved/series/).

import type { Kda, LineWord } from "../../fixtures/week3";
import type { Score } from "../../parts";
import type { RoleKey } from "../../rift";

/** When and what the series is: `Bo3 · Split 1 Week 3 · Sat 16 Jan`, then the time. */
export interface SeriesWhen {
  /** Unset where the league page never listed it. */
  format?: string;
  competition: string;
  week: number;
  day: string;
  date: string;
  local: string;
}

/** A team in the scorebug: code, name and record as of when the page is opened. */
export interface Side {
  code: string;
  name: string;
  record: string;
}

/** A player or coach, who opens his card. */
export interface Person {
  /** His card's id (`/player/$playerId`, `/coach/$coachId`). */
  id: string;
  name: string;
  /** No card yet: an unpriced signing before his first series is final, so his name is no link (#1280). */
  noCard?: true;
  /** One of your players: the dot after his name. */
  mine?: boolean;
  /** His effective ownership for the week, in per cent: `40` for 40% (Craig, 9 Dec 2026). Unset before the week's deadline. */
  eoPct?: number;
  /** Your stake in him, counted as effective ownership counts it: 1 starting, 1.5 Captain, 2 under
   *  Double Captain, 0 when you don't start him. Unset with no team, so no root-for figure. */
  stake?: number;
}

/** One player's game: champion, K/D/A, the lines he earned (Events), one twice for two solo kills or steals, and points; `counts` fills it as one of his best 2. */
export interface GameCell {
  champion: string;
  kda: Kda;
  lines: readonly LineWord[];
  points: number;
  counts: boolean;
  /** The role he played in it, where not his listed one: the game sits in that role's row (Craig, 8 Dec 2026). */
  played?: RoleKey;
}

/** The coach's game: the coach lines that scored, and points. */
export interface CoachCell {
  lines: readonly LineWord[];
  points: number;
  counts: boolean;
}

export interface PlayerLine extends Person {
  role: RoleKey;
  /** A sub: `Sub` under his name, his row under the player he replaced. */
  sub?: boolean;
  /** One per game; null where he sat out. */
  games: (GameCell | null)[];
  /** His best-2 total. */
  total: number;
}

export interface CoachLine extends Person {
  games: CoachCell[];
  /** His best-2 total, the series result included once final. */
  total: number;
  /** The series result's points once final (`W +3`, `L −1`). */
  result?: number;
}

export interface TeamSheet extends Side {
  players: PlayerLine[];
  coach: CoachLine;
}

/** A game played (its winner, null until known, its length and its VOD, where there is one), or the one being played (its clock). */
export type Game = { winner: string | null; length: string; vod?: string } | { clock: string };

/** A series under way or over: the games, both teams' grids, and your points beside the average
 *  manager's (convex/gameweeks/seriesLine.ts), the Average null before the week's figures are in. */
export interface PlayedSeries {
  id: string;
  when: SeriesWhen;
  /** Games won, home's first. */
  score: Score;
  games: Game[];
  home: TeamSheet;
  away: TeamSheet;
  line: { you: number | null; average: number | null };
}

export interface Roster extends Side {
  players: (Person & { role: RoleKey })[];
  coach: Person;
}

/** A series before it starts: both rosters. */
export interface NextSeries {
  id: string;
  when: SeriesWhen;
  home: Roster;
  away: Roster;
}

/** The page in each state its picture draws. */
export type SeriesView = { state: "final" | "notFinal"; series: PlayedSeries } | { state: "live"; series: PlayedSeries } | { state: "next"; series: NextSeries };
