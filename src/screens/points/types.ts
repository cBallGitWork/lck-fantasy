import type { Score, SeriesRow, SeriesState, WeekNav } from "../../parts";
import type { Mark, PersonRole, RoleKey, SlotKey } from "../../rift";
import type { Kda, LineWord } from "../../fixtures/week3";
import type { Tier, TierGaps } from "../../../convex/leagues/tiers";

/** One game a player played: its champion, won or lost (neither while live), its points, and whether it counts. */
export interface PointsGame {
  game: number;
  champion?: string;
  /** His K/D/A; a coach has none. */
  kda?: Kda;
  /** The scoring lines that gave points, as words; empty when none did or none are known. */
  lines: readonly LineWord[];
  won?: boolean;
  /** The live game's clock. */
  clock?: string;
  points: number;
  counted: boolean;
}

/** One series a player's team has under way or over this week, from his team's side. */
export interface StartedSeries {
  id: string;
  /** `Wed`. */
  day: string;
  opponent: string;
  /** Games won, his team's first. */
  score: Score;
  state: Exclude<SeriesState, "next">;
  /** The coach's +3 for a series won or −1 for one lost, once it's over. */
  coachResult?: number;
  points: number;
  games: PointsGame[];
}

/** One still to come: its time in the manager's own zone, with no score and no points yet. */
export interface ComingSeries {
  id: string;
  day: string;
  opponent: string;
  state: "next";
  /** `8:00am`. */
  local: string;
}

export type PointsSeries = StartedSeries | ComingSeries;

export interface PointsPlayer {
  name: string;
  hangul: string;
  team: string;
  role: PersonRole;
  /** The id his player or coach card is reached by. */
  cardId: string;
  mark?: Mark;
  /** The week's points; absent when he didn't play. */
  points?: number;
  /** His points count towards the total: false for a bench player with no Bench Boost and no auto-sub (spec/12, Points). */
  counts: boolean;
  series: PointsSeries[];
}

export interface PointsStarter extends PointsPlayer {
  slot: SlotKey;
  /** The role a Flex plays. */
  plays?: RoleKey;
  /** The Captain's week: his points before the multiplier, the multiplier, and the average Captain's points. His own points are already the result. */
  captain?: { before: number; by: number; average: number };
}

/** A line of Your week: one of the Stars, the Flop or one of the Killers; each group listed by points. */
export interface WeekPick {
  label: "Star" | "Flop" | "Killer";
  name: string;
  team: string;
  points: number;
  /** Effective ownership. */
  ownedPct: number;
}

interface LeagueRank {
  name: string;
  /** Overall's tier after its name (`Overall · Emerald I`). */
  tier?: Tier;
  rank: string;
  /** Places moved: up when positive. */
  move: number;
}

/** Everything Points shows; the backend feeds it once a later issue wires it. */
export interface PointsData {
  team: string;
  hangul: string;
  week: WeekNav;
  /** The week's number, for Highest's link to that manager's week. */
  weekNumber: number;
  total: number;
  /** All the week's points are final. */
  final: boolean;
  /** Null before anyone has scored: a dash (Craig, 9 Dec 2026). */
  average: number | null;
  highest: number;
  /** The id of the manager with the week's Highest: Highest › opens his team for the week (Craig, 8 Dec 2026). */
  highestBy: string;
  /** The series being played now, if one is. */
  live?: { home: string; away: string; game: number };
  starters: PointsStarter[];
  bench: PointsPlayer[];
  /** No Flop row until a starter has played (Craig, 9 Dec 2026). */
  yourWeek: WeekPick[];
  leagues: LeagueRank[];
  /** The points to your next Overall tier and your room over the tier below (spec/08); none above Challenger, none below Iron IV, neither while Unranked. */
  tierGaps: TierGaps;
  series: readonly SeriesRow[];
}

export { VIEWS as POINTS_VIEWS, type BoardView as PointsView } from "../../rift";
