// Money as every page writes it. An amount in won is written by shared/money.ts, which the server shares.
import { formatWon, WON_PER_M } from "../../../shared/money";

export { formatWon, WON_PER_M };

/** A price held in m, written as every page writes money. */
export const money = (priceM: number) => formatWon(priceM * WON_PER_M);

/** A price held in m, as won. */
export const mToWon = (priceM: number) => Math.round(priceM * WON_PER_M);

/** An amount as `formatWon` writes it, a whole one with no decimal: a limit's size where it is news, `₩110m` (approved/playoffs-popup/). */
export const formatWonShort = (won: number) => formatWon(won).replace(/\.0m$/, "m");

/** An amount in won, as m: what the server sends, as the pages hold it. None for none, as one never priced has (#1201). */
export function wonToM(won: number): number;
export function wonToM(won: number | null): number | null;
export function wonToM(won: number | null): number | null {
  return won === null ? null : won / WON_PER_M;
}
