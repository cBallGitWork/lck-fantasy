import { hasBirthday } from "../../../shared/birthday";

/** Whom a cake is for: the name on show, and beside it his id, the handle he is kept by (a coach's is his team's code). */
export interface BirthdayOf {
  id?: string;
  name: string;
}

/** Whether it is his birthday's gameweek: birthdays are kept by handle, so by his id, which a new name leaves alone (Craig,
 *  8 Dec 2026), or by his name, as a coach's is and where a row has no id. */
export const isBirthday = ({ id, name }: BirthdayOf): boolean => hasBirthday(name) || (id !== undefined && hasBirthday(id));
