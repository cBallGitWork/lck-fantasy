// Home's words, named once. Every word a player reads on this screen lives here
// (approved/home/, as the pictures have them).

import { CARD_EMPTY_TAB, DOT, HEADS, weekName, weekSeries } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { WORDS as FOLLOWING } from "../following/words";
import { WORDS as TRANSFERS } from "../transfers/words";
import type { FactKind } from "./types";

export const WORDS = {
  live: "Live",
  streams: "Streams",
  more: "More ▾",
  muted: "Muted",
  /** The picker's sub-band over your players in the live series, and its figures' head. */
  yourPlayers: "Your players",
  pts: HEADS.pts,
  pickTeam: SCREEN_NAME.pickTeam,
  pickSquad: SCREEN_NAME.createTeam,
  /** The lineup's tag while its nine wait on Pick your squad for Save team. */
  notSaved: "Not saved",
  transfers: SCREEN_NAME.transfers,
  freeTransfers: HEADS.freeTransfers,
  unlimited: TRANSFERS.unlimited,
  /** The Deadline panel's row for the buff played for the coming week. */
  buff: "Buff",
  /** Over the next three deadlines. */
  nextDeadlines: "Next deadlines",
  /** The phone's foot bar, Pick Team and Transfers, for a screen reader. */
  yourTeam: "Your team",
  /** After a figure in a row: `19 pts`, `9% owned`. */
  ptsAfter: "pts",
  ownedAfter: "owned",
  bench: HEADS.bench,
  points: "Points",
  average: HEADS.average,
  highest: HEADS.highest,
  owned: HEADS.owned,
  following: SCREEN_NAME.following,
  followNoOne: FOLLOWING.followNoOne,
  /** Following, before anyone you follow has a finished series. */
  noSeries: CARD_EMPTY_TAB["This week"],
  allManagers: "All managers",
  leagues: SCREEN_NAME.leagues,
  allLeagues: HEADS.allLeagues,
  /** A followed manager's key, as the picture has it and spec/14 settles (Craig, 16 Nov 2026); it opens the picker. Kept through the Broadcast readers (#339). */
  cheer: "Cheer / Jeer",
  /** A stream's picker, for a screen reader. */
  stream: "Stream",
} as const;

/** Each fact's word, after its mark (approved/home/, What binds 7). */
export const FACT_WORD: Record<FactKind, string> = {
  star: "Star",
  flop: "Flop",
  captained: "Most captained",
  bought: "Most bought",
  sold: "Most sold",
};

/** `Week 4 deadline`: the Deadline panel's title. */
export const deadlineTitle = (week: number) => `${weekName(week)} deadline`;

/** `Split 2 deadlines`: over the next split's first deadlines, between the splits. */
export const splitDeadlines = (split: string) => `${split} deadlines`;


/** `Week 3 series`: the series panel's title. */
export const seriesTitle = weekSeries;

/** `Requests 2`: the link to those who ask to follow you. */
export const requestsWaiting = (count: number) => `${FOLLOWING.requests} ${count}`;

/** `Week 4 so far`: All managers' sub-band over the coming week's transfers. */
export const weekSoFar = (week: number) => `${weekName(week)} so far`;

/** `Game 2 · Best of 3`: the live series' game and length. */
export const gameOf = (game: number, bestOf?: string) => [`Game ${game}`, ...(bestOf === undefined ? [] : [bestOf])].join(DOT);

/** `Cheer sent`: a feed row's key once this week's cheer or jeer is sent. */
export const sentWord = (kind: string) => `${kind} sent`;
