// Price changes' words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS, weekName } from "../../parts";

export const WORDS = {
  title: "Price changes",
  hangul: "가격 변동",
  /** The table's column heads. */
  player: HEADS.player,
  was: "Was",
  now: "Now",
  owned: HEADS.owned,
  /** The two lists' heads. */
  rises: "Rises",
  falls: "Falls",
  /** A list before the first move. */
  noMoves: "No moves yet",
  /** Before when the week's prices changed: `Changed Wed 13 Jan 7:45am`, in your time. */
  changed: "Changed",
  /** The way to the Help page's formula (spec/02). */
  howPricesMove: "How prices move",
  /** A week in the address with no prices, such as `/price-changes/99`. */
  noWeek: "No price changes for this week",
} as const;

/** `Week 4 prices`: the week the step bar shows. */
export const weekPrices = (week: number) => `${weekName(week)} prices`;

/** `T1 · Mid`: a row's team and role. */
export const teamRole = (team: string, role: string) => `${team}${DOT}${role}`;
