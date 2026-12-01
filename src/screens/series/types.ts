// What the Series page is fed (docs/design/approved/series/). The fixture feeds it until the
// backend does: series and lines (#36), best 2 and coach lines (#30), live points (#34), and You
// and Average (#484).

import type { SeriesLine } from "../../../convex/gameweeks/seriesLine";
import type { Kda } from "../../fixtures/games";
import type { RoleKey } from "../../rift";

/** A player's scoring lines Events lists, in its order (spec/12, Series page). One a time it was
 *  earned: two solo kills in a game are two. */
export const PLAYER_EVENTS = ["firstBlood", "solo", "steal", "quadra", "penta", "gold", "deathless"] as const;
export type PlayerEvent = (typeof PLAYER_EVENTS)[number];

/** A coach's lines Events lists under the players', in its order. */
export const COACH_EVENTS = ["firstTower", "drakes", "barons", "elders", "quickWin"] as const;
export type CoachEvent = (typeof COACH_EVENTS)[number];

/** When and what the series is: `Bo3 · Split 1 Week 3 · Sat 16 Jan`, then the time. */
export interface SeriesWhen {
  format: string;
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
  hangul: string;
  /** One of your players: the dot after his name. */
  mine?: boolean;
}

/** One player's game: champion, K/D/A, the lines he earned, and points; `counts` boxes it as one of his best 2. */
export interface GameCell {
  champion: string;
  kda: Kda;
  lines: readonly PlayerEvent[];
  points: number;
  counts: boolean;
  /** Player of the Game. */
  pog?: boolean;
}

/** The coach's game: the coach lines that scored, and points. */
export interface CoachCell {
  lines: readonly CoachEvent[];
  points: number;
  counts: boolean;
}

export interface PlayerLine extends Person {
  role: RoleKey;
  /** A sub: his own row under the player he replaced, `Sub` under his name. */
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

/** A game played (its winner, length and VOD), or the one being played (its clock). */
export type Game = { winner: string; length: string; vod: string } | { clock: string };

/** A series under way or over: the games, both teams' grids, and your points beside the average
 *  manager's (convex/gameweeks/seriesLine.ts). */
export interface PlayedSeries {
  id: string;
  when: SeriesWhen;
  games: Game[];
  home: TeamSheet;
  away: TeamSheet;
  line: SeriesLine;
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
export type SeriesView = { state: "final"; series: PlayedSeries } | { state: "live"; series: PlayedSeries } | { state: "next"; series: NextSeries };
