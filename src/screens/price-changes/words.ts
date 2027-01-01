// Price changes' words, named once. Every word a player reads on this screen lives here.

import { HEADS } from "../../parts";
import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  title: SCREEN_NAME.priceChanges,
  /** After the week in the head: `Week 4 prices`. */
  prices: "prices",
  /** The table's column heads. */
  player: HEADS.player,
  was: "Was",
  now: "Now",
  owned: HEADS.owned,
  /** The band over your own players who moved. */
  yourPlayers: "Your players",
  /** Before the season's first move. */
  noMovesYet: "No moves yet",
  /** None of yours moved, or nobody did that week. */
  noMoves: "No moves",
  /** Before when the week's prices changed: `Changed 13 Jan 7:45am`, in your time. */
  changed: "Changed",
  /** The way to the Help page's formula (spec/02). */
  howPricesMove: "How prices move",
  /** A week in the address with no prices, such as `/price-changes/99`. */
  noWeek: "No price changes for this week",
} as const;

const WAY_NAME = { rise: "Rises", fall: "Falls" } as const;

/** A list's name: `Rises`, or `Other rises` where your own players' moves stand above it. */
export const wayName = (way: keyof typeof WAY_NAME, other: boolean) => (other ? `Other ${WAY_NAME[way].toLowerCase()}` : WAY_NAME[way]);

/** A list with nobody in it: `No rises`, `No other falls`. */
export const noneThatWay = (way: keyof typeof WAY_NAME, other: boolean) => `No ${wayName(way, other).toLowerCase()}`;

/** `46% owned`, after his role on a phone, where the list has no heads. */
export const ownedBy = (share: string) => `${share} owned`;
