import type { Score, SeriesRow, SeriesState, SplitStanding, Standing, WeekNav } from "../../parts";
import type { Go } from "../../paths";
import type { Mark, PersonRole, RoleKey, SlotKey } from "../../rift";
import type { Kda } from "../../fixtures/week3";
import type { WorkedLine } from "../../server/games";
import type { TierGaps } from "../../../convex/leagues/tiers";

/** One game a player played: its champion, won or lost (neither while live), its points, and whether it counts. */
export interface PointsGame {
  game: number;
  champion?: string;
  /** His K/D/A; a coach has none. */
  kda?: Kda;
  /** The scoring lines that gave or took points, each with what it was worth; empty when none did or none are known. */
  lines: readonly WorkedLine[];
  /** Null once it is over with its winner still to come: the live feed names none. */
  won?: boolean | null;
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
  team: string;
  role: PersonRole;
  /** The id his player or coach card is reached by. */
  cardId: string;
  mark?: Mark;
  /** The week's points; absent when he didn't play. */
  points?: number;
  /** He had no game all week, said as `Didn't play`; before the week is over he may still have one. */
  satOut: boolean;
  /** His points count towards the total: false for a bench player with no Bench Boost and no auto-sub (spec/12, Points). */
  counts: boolean;
  /** An auto-sub: a bench player in the slot he came on for, or the starter he replaced on the bench (spec/12, Points). */
  autoSub?: boolean;
  series: PointsSeries[];
}

export interface PointsStarter extends PointsPlayer {
  slot: SlotKey;
  /** The role a Flex plays. */
  plays?: RoleKey;
  /** The Captain's week: his points before the multiplier, and the multiplier. His own points are already the result. */
  captain?: { before: number; by: number };
}

/** A line of Your week: one of the Stars, the Flop or one of the Killers; each group listed by points. */
export interface WeekPick {
  label: "Star" | "Flop" | "Killer";
  /** The id he is kept by, which his cake goes by. */
  id?: string;
  name: string;
  team: string;
  /** His card. */
  go?: Go;
  points: number;
  /** Effective ownership. */
  ownedPct: number;
}

interface LeagueRank {
  id: string;
  name: string;
  /** `3rd`; a dash before you hold one. */
  rank: string;
  /** Places moved: up when positive; null when it held. */
  move: number | null;
}

/** Everything Points shows. */
export interface PointsData {
  team: string;
  week: WeekNav;
  /** The week's number, for Highest's link to that manager's week. */
  weekNumber: number;
  total: number;
  /** What the week's extra transfers took off the total, and how many they were: the hit's points over the season's points a transfer. None in a week with no hit. */
  hit?: { points: number; transfers: number };
  /** All the week's points are final. */
  final: boolean;
  /** Null before anyone has scored: a dash (Craig, 9 Dec 2026). */
  average: number | null;
  /** The week's Highest and the id of the manager who has it: Highest › opens their team for the week (Craig, 8 Dec 2026), the number alone where they have no page (`by` null). A dash before anyone has scored. */
  highest: { points: number; by: string | null } | null;
  /** The most a team could have scored in the week (spec/12, Perfect score). A dash before anyone has scored. */
  perfect: number | null;
  /** The series being played now, if one is. */
  live?: { home: string; away: string; game: number };
  /** Empty, as the bench, in a week with no team saved for its split (spec/03). */
  starters: PointsStarter[];
  bench: PointsPlayer[];
  /** No Flop row until a starter has played (Craig, 9 Dec 2026). */
  yourWeek: WeekPick[];
  /** Your place on Overall, in Leagues; none before you are in its table. */
  overall?: Standing;
  /** Your rank in the split being played, from the season's second split (spec/08). */
  overallSplit?: SplitStanding;
  /** Every league but Overall. */
  leagues: LeagueRank[];
  /** The points to your next Overall tier and your room over the tier below (spec/08); none above Challenger, none below Iron IV, neither while Unranked. */
  tierGaps: TierGaps;
  series: readonly SeriesRow[];
}
