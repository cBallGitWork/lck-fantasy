// Birthday week (spec/13): in the gameweek of a player's birthday, a cake by his name everywhere and
// a banner on his card. Looks only, no points. Birthdays come with the player data.

import lckBirthdays from "../data/lck/birthdays.json";
import { currentGameweek } from "../convex/leagues/membership";
import { REGION, REGION_KEY, SEASON_DATA, type RegionKey } from "./region";
import { MS_PER_WEEK } from "./time";
import { zoneDate } from "./zone";

/** Each region's birthdays file, data/<region>/birthdays.json. The LEC has none yet: no source is linked (#1018). */
const BIRTHDAY_FILES: Partial<Record<RegionKey, { birthdays: Record<string, string> }>> = { lck: lckBirthdays };

/** A region's rostered players' and coaches' birthdays, `YYYY-MM-DD`, by handle, from its own file, so a handle in
 *  another region never takes them; a region with no file has none. */
export const birthdaysOf = (region: RegionKey): Readonly<Record<string, string>> => BIRTHDAY_FILES[region]?.birthdays ?? {};

/** The region's birthdays, by handle; one with none has no cake. */
export const BIRTHDAYS = birthdaysOf(REGION_KEY);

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

/** A gameweek's number and its deadline, as the season's data holds it. */
type Gameweek = { number: number; deadline: string };

/**
 * The gameweek it is at `now`, as every other page counts it (`currentGameweek`: the latest whose
 * deadline has passed), from its deadline to the next one's, or a week on after the last. Before the
 * first deadline no week has started, so there is none: no cakes.
 */
export function birthdayWeekAt(gameweeks: readonly Gameweek[], now: number): { from: number; to: number } | null {
  const deadlines = gameweeks.map((g) => ({ number: g.number, deadline: Date.parse(g.deadline) }));
  if (!deadlines.some((g) => g.deadline <= now)) return null;
  const number = currentGameweek(deadlines, now);
  const from = deadlines.find((g) => g.number === number)!.deadline;
  const next = deadlines.find((g) => g.number === number + 1);
  return { from, to: next === undefined ? from + MS_PER_WEEK : next.deadline };
}

/** The week's birthdays, in lower case, kept per week so each name's lookup doesn't read them all again. */
const byWeek = new Map<number, ReadonlySet<string>>();

/** Whether `handle`, in any case, as a page's id is in lower, has a birthday in the gameweek at `now` (the clock,
 *  read as the page draws), so an open tab moves on at each deadline. None before the season's first deadline. */
export function hasBirthday(handle: string, now = Date.now()): boolean {
  const week = birthdayWeekAt(SEASON_DATA.gameweeks, now);
  if (week === null) return false;
  let handles = byWeek.get(week.from);
  if (handles === undefined) {
    handles = new Set([...birthdaysInWeek(BIRTHDAYS, week.from, week.to, REGION.timeZone)].map((one) => one.toLowerCase()));
    byWeek.set(week.from, handles);
  }
  return handles.has(handle.toLowerCase());
}
