import { createContext, useContext } from "react";
import { hasBirthday } from "../../../shared/birthday";

/** Whom a cake is for: the name on show, and beside it his id, the handle he is kept by (a coach's is his team's code). */
export interface BirthdayOf {
  id?: string;
  name: string;
}

/** The clock the cakes go by: the sim's moment on the sim, which the app hands in (`BirthdayClock.Provider`), the real time otherwise. */
export const BirthdayClock = createContext<() => number>(Date.now);

/** Whether it is his birthday's gameweek by the app's clock: birthdays are kept by handle, so by his id, which a new name
 *  leaves alone (Craig, 8 Dec 2026), or by his name, as a coach's is and where a row has no id. */
export function useIsBirthday({ id, name }: BirthdayOf): boolean {
  const at = useContext(BirthdayClock)();
  return hasBirthday(name, at) || (id !== undefined && hasBirthday(id, at));
}
