// Money as every page writes it. An amount in won is written by shared/money.ts, which the server shares.
import { formatWon, WON_PER_M } from "../../../shared/money";

export { formatWon, WON_PER_M };

/** A price held in m, written as every page writes money. */
export const money = (priceM: number) => formatWon(priceM * WON_PER_M);

/** A price held in m, as won. */
export const mToWon = (priceM: number) => Math.round(priceM * WON_PER_M);

/** An amount in won, as m: what the server sends, as the pages hold it. */
export const wonToM = (won: number) => won / WON_PER_M;
