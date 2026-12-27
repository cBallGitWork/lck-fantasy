// One way to show money: in m with the league's sign in front, as its data holds it, to one decimal,
// as FPL does (`7.5m` after the sign; Craig, 16 Nov 2026).
import { MINUS } from "./figures";
import { REGION } from "./region";

/** A price in m is millions of won (spec/02). */
export const WON_PER_M = 1_000_000;

/** An amount in won, written as every page writes money: the sign, then `18.5m`, a minus in front when below zero. */
export const formatWon = (won: number): string => formatMoney(won, REGION.currency);

/** An amount as `formatWon` writes it, with a given region's sign: the server's, which has no region of its own (`€18.5m`). */
export function formatMoney(won: number, currency: string): string {
  const amount = (Math.abs(won) / WON_PER_M).toFixed(1);
  return `${won < 0 ? MINUS : ""}${currency}${amount}m`;
}
