// Profile's words, named once. Every word a player reads on this screen lives here.
import { CHEERS_RECEIVED, DOT, HEADS, plural, weekName } from "../../parts";
import { WORDS as FOLLOWING } from "../following/words";
import { WORDS as TRANSFERS } from "../transfers/words";
import type { FollowState } from "./fixtures";

/** `100+`: the week's cheers and jeers, counted as Following counts them. */
export { cheersCount } from "../following/words";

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
  /** A two-region manager's halves, for a reader (spec/16). */
  regions: "Regions",
  leagues: "Leagues",
  /** The week's cheers and jeers, under the bench; and its one line in a week with none (spec/14). */
  cheers: CHEERS_RECEIVED,
  noCheers: FOLLOWING.noCheers,
  /** An address naming no manager: `/manager/nobody`, with Leagues › under it. */
  noSuchManager: "No such manager",
  bench: HEADS.bench,
  /** In place of a pick's series when his team's lineup had no game for him that week. */
  didntPlay: "Didn't play",
  /** What the dash in place of his points says to a screen reader. */
  noPoints: "No points",
  /** A swap's slot, on Transfers. */
  slot: "Slot",
  pts: HEADS.pts,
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
  /** A week whose transfers were all free (spec/03). */
  unlimited: TRANSFERS.unlimited,
  /** A follow request sent: nothing shows until they accept (spec/14). */
  asked: "Request sent. You follow them once they accept.",
  /** No transfers to show, and why this week's may be missing (spec/12, Manager profile). */
  noTransfers: "No transfers yet",
  transfersHeld: "A week's transfers show after its deadline.",
  /** Follow, or its undo, that didn't go through: a manager who blocked you reads the same, so a block isn't announced. */
  followFailed: "Couldn't do that. Try again.",
} as const;

/** `Loading Week 3's team`: what a reader hears while her team is on its way. */
export const weekTeam = (week: number) => `Loading ${weekName(week)}'s team`;

/** `1 · Mid`: a bench player's place and role, on a phone's row. */
export const benchRole = (order: number, role: string) => `${order}${DOT}${role}`;

/** `Double Captain · 3 hits`, `1 free`: what a week's transfers cost, the buff played first. */
export const transfersCost = ({ buff, hits, unlimited, made }: { buff: string | null; hits: number; unlimited: boolean; made: number }) =>
  [...(buff === null ? [] : [buff]), hits > 0 ? plural(hits, "hit") : unlimited ? WORDS.unlimited : `${made} free`].join(DOT);

/** Follow refused at the cap, requests still waiting counted (spec/14): `You can follow up to 50 managers, requests included.`. */
export const followCapped = (cap: number) => `You can follow up to ${cap} managers, requests included.`;
