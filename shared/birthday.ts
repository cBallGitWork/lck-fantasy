// Birthday week (spec/13): in the gameweek of a player's birthday, a cake by his name everywhere and
// a banner on his card. Looks only, no points. Birthdays come with the player data.

import birthdays from "../data/lck/birthdays.json";
import { REGION, SEASON_DATA } from "./region";
import { MS_PER_WEEK } from "./time";
import { zoneDate } from "./zone";

/** Each rostered player's and coach's birthday, `YYYY-MM-DD`, by handle; one with none has no cake. */
export const BIRTHDAYS: Readonly<Record<string, string>> = birthdays.birthdays;

/**
 * Whether `birthdate`'s day falls in the gameweek from its deadline (`from`) to the next (`to`), each
 * day read in `zone`: the deadline's day is the week's first, the next deadline's day is the next week's.
 * A 29 February birthday falls on 1 March in a year without one.
 */
export function birthdayInWeek(birthdate: string, from: number, to: number, zone: string): boolean {
  const [, month, day] = birthdate.split("-").map(Number);
  if (month === undefined || day === undefined) throw new Error(`Birthday "${birthdate}" is not YYYY-MM-DD.`);
  const first = zoneDate(from, zone);
  const next = zoneDate(to, zone);
  const years = new Set([new Date(first).getUTCFullYear(), new Date(next).getUTCFullYear()]);
  return [...years].some((year) => {
    const birthday = Date.UTC(year, month - 1, day);
    return birthday >= first && birthday < next;
  });
}

/** The handles with a birthday in the gameweek from `from` to `to`. */
export function birthdaysInWeek(all: Readonly<Record<string, string>>, from: number, to: number, zone: string): ReadonlySet<string> {
  return new Set(Object.entries(all).filter(([, birthdate]) => birthdayInWeek(birthdate, from, to, zone)).map(([handle]) => handle));
}

/** The season's gameweek now: the last one whose deadline has passed, as the season's data marks it
 *  (each gameweek before `toCome`), from its deadline to the next one's, or a week on after the last. */
function currentWeek(gameweeks: readonly { deadline: string; state: string }[]): { from: number; to: number } | null {
  const started = gameweeks.filter((g) => g.state !== "toCome");
  const now = started.at(-1);
  if (now === undefined) return null;
  const from = Date.parse(now.deadline);
  const next = gameweeks[started.length];
  return { from, to: next === undefined ? from + MS_PER_WEEK : Date.parse(next.deadline) };
}

const WEEK = currentWeek(SEASON_DATA.gameweeks);

/** The handles whose birthday is in the season's gameweek now: the cake goes by each of their names. */
export const BIRTHDAY_WEEK: ReadonlySet<string> = WEEK === null ? new Set() : birthdaysInWeek(BIRTHDAYS, WEEK.from, WEEK.to, REGION.timeZone);

/** Whether `name` has a birthday this gameweek. */
export const hasBirthday = (name: string) => BIRTHDAY_WEEK.has(name);
