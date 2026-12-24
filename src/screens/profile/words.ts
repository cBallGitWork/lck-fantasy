// Profile's words, named once. Every word a player reads on this screen lives here.
import { DOT, HEADS, weekName } from "../../parts";
import type { FollowState } from "./fixtures";

/** Profile's tabs, by id, in their order. */
export const TABS = ["Points", "History", "Transfers"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof TABS)[number], string> = {
  Points: "Points",
  History: "History",
  Transfers: "Transfers",
};

/** The follow key, by the state it shows (spec/14). */
export const FOLLOW_LABEL: Record<Exclude<FollowState, "self">, string> = { following: "✓ Following", follow: "Follow", requested: "Requested" };

export const WORDS = {
  /** The tab list's name, for a reader. */
  profile: "Profile",
  leagues: "Leagues",
  /** An address naming no manager: `/manager/nobody`, with Leagues › under it. */
  noSuchManager: "No such manager",
  average: HEADS.average,
  highest: HEADS.highest,
  bench: HEADS.bench,
  slot: "Slot",
  player: HEADS.player,
  pts: HEADS.pts,
  series: HEADS.series,
  week: HEADS.week,
  total: HEADS.total,
  weekRank: "Week rank",
  overall: "Overall rank",
  move: "Rank move",
  transfers: "Transfers",
  cost: "Cost",
  bank: HEADS.bank,
  value: "Value",
  buff: "Buff",
  /** History: the table's name, for a reader. */
  history: "History",
  buffsLeft: "Buffs left:",
  /** History: each ended season's final tier and rank on Overall (spec/08). */
  pastSeasons: HEADS.pastSeasons,
  season: HEADS.season,
  tier: "Tier",
  rank: "Rank",
  out: "Out",
  in: "In",
  ptsGained: "Pts gained",
} as const;

/** `Loading Week 3's team`: what a reader hears while her team is on its way. */
export const weekTeam = (week: number) => `Loading ${weekName(week)}'s team`;

/** `Cheers and jeers · Week 3`: the side's head on Points. */
export const cheersWeek = (cheers: string, week: number) => `${cheers}${DOT}${weekName(week)}`;

/** `Cheer from Dan`: under a cheer or jeer, before the sender's name. */
export const fromWord = "from";
