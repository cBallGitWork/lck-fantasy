// Following's words, named once. Every word a player reads on this screen lives here.

import { CHEER_LABEL, plural, pointsOf } from "../../parts";
import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  /** The page's title, and its list of the managers you follow. */
  following: SCREEN_NAME.following,
  followNoOne: "You follow no one",
  /** Under it, the way to someone to follow. */
  findManagers: "Find managers in Leagues",
  requests: "Requests",
  noRequests: "No requests",
  accept: "Accept",
  decline: "Decline",
  noCheers: "No cheers or jeers this week",
  followers: "Followers",
  unfollow: "Unfollow",
  /** The Following list's part for the requests you sent that are still waiting, each with Cancel (spec/14). */
  requested: "Requested",
  /** Under a manager you've asked, who hasn't answered. */
  waiting: "Waiting",
  remove: "Remove",
  block: "Block",
  /** The Followers list's part for the managers you've blocked. */
  blocked: "Blocked",
  unblock: "Unblock",
  /** Block's confirm, under its title. */
  blockLine: "They can't follow you again.",
  /** A series row's tag for spec/14's big Captain: a Captain's big score in that series. */
  bigCaptain: "Big Captain",
  /** Before a series' end time: `Ended Sat 10:20am`. */
  ended: "Ended",
  /** After a manager's points in a series: `20 pts`. */
  pts: "pts",
  /** On the strip over a week's deadline rows, before the deadline. */
  transfers: SCREEN_NAME.transfers,
  /** After what a deadline row's swaps have gained between them: `+17 so far`. */
  soFar: "so far",
  /** A phone's key on a deadline row: opens its swaps, and shuts them. */
  show: "Show ▾",
  hide: "Hide ▴",
  /** After a deadline row's points taken: `−6 pts hit`. */
  hit: "hit",
  /** Between a swap's two players, for a screen reader: `T1 Doran for GEN Kiin`. */
  swapFor: "for",
  /** A feed row's key (spec/14), a thumb at each end. */
  cheerKey: "Cheer / Jeer",
  /** A picker's receiver with no transfers at the deadline. */
  noTransfers: "no transfers",
  /** The cheer picker's lines, for a reader. */
  line: "Pick a line",
  cancel: "Cancel",
  send: "Send",
} as const;

/** `Block Kiin Bean?`: the confirm's title, the follower as their team's name. */
export const blockTitle = (team: string) => `${WORDS.block} ${team}?`;

/** A key's name for a screen reader, where the same key repeats down a list: `Accept Ruler of None`. */
export const named = (key: string, team: string) => `${key} ${team}`;

/** `of 50`: after how many you follow, how many you may. */
export const ofCap = (cap: number) => `of ${cap}`;

/** `+ 2 more ›`: opens the swaps a deadline row doesn't list. */
export const more = (n: number) => `+ ${n} more ›`;

/** `100+`: the cheers and jeers you got, when more came than the list of the newest shows; else the plain number, `37`. */
export const cheersCount = (shown: number, cut: boolean) => (cut ? `${shown}+` : `${shown}`);

/** A phone's `Show` or `Hide` for a screen reader: `Show Deft Tomorrow's transfers`. */
export const showLabel = (open: boolean, team: string) => `${open ? "Hide" : "Show"} ${team}'s transfers`;

/** `Cheer sent`. */
export const sent = (kind: string) => `${kind} sent`;

/** `1 transfer`, `5 transfers`. */
export const transferCount = (n: number) => plural(n, "transfer");

/** `12 × 1.5`: the Captain's points before the multiplier, and the multiplier, once by his total. */
export const captainSum = (before: number, multiplier: number) => `${pointsOf(before)} × ${multiplier}`;

/** `31 pts so far`: a picker's receiver's week. */
export const ptsSoFar = (points: number) => `${pointsOf(points)} pts so far`;

/** The picker's title: `Cheer or jeer Deft Tomorrow`. */
export const pickerTitle = (team: string) => named(CHEER_LABEL, team);
