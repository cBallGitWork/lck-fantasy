// How the profile writes its figures, in one home.
import { count, money, NONE } from "../../parts";

/** A count or rank with thousands marked: `21,804`; `—` when absent. */
export const countOrNone = (n: number | undefined) => (n === undefined ? NONE : count(n));

/** An amount in m: `₩100.9m`; `—` when absent. */
export const moneyOrNone = (m: number | undefined) => (m === undefined ? NONE : money(m));
