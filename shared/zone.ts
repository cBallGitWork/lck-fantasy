// A time zone's calendar, read once: an instant's wall clock and date in a zone, and where its day ends.
import { DAYS_PER_WEEK, MS_PER_DAY, MS_PER_SECOND } from "./time";

/** Each zone's clock reader, made once: making one takes far longer than reading it, and the server gets a second a job. */
const clocks = new Map<string, Intl.DateTimeFormat>();

function clockOf(zone: string): Intl.DateTimeFormat {
  const made = clocks.get(zone);
  if (made !== undefined) return made;
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  clocks.set(zone, clock);
  return clock;
}

/** `instant`'s wall clock in `zone`, read as if it were UTC, to the second. */
function wallClock(instant: number, zone: string): number {
  const parts = clockOf(zone).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
}

/** Whether this runtime knows the zone: a picked zone can stop existing, and a browser can report none. */
export const isZone = (zone: string | undefined): zone is string => {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

/** `instant`'s date in `zone`, as that date's UTC midnight. */
export const zoneDate = (instant: number, zone: string) => {
  const wall = wallClock(instant, zone);
  return wall - (((wall % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);
};

/** The days of the week, as JavaScript counts them (0 is Sunday). */
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** The date that starts `instant`'s week in `zone`, for a week starting on `startsOn`, as that date's UTC midnight. */
export function weekStart(instant: number, zone: string, startsOn: Weekday): number {
  const date = zoneDate(instant, zone);
  const since = (new Date(date).getUTCDay() - WEEKDAYS.indexOf(startsOn) + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  return date - since * MS_PER_DAY;
}

/** `instant`'s year in `zone`: 00:30 KST on 1 January is the new year, though UTC is still on the old
 *  (spec/10, Craig, 9 Dec 2026). */
export const zoneYear = (instant: number, zone: string) => new Date(zoneDate(instant, zone)).getUTCFullYear();

/** How far `zone`'s wall clock runs ahead of UTC at `instant`, in ms. */
const offset = (instant: number, zone: string) => wallClock(instant, zone) - Math.floor(instant / MS_PER_SECOND) * MS_PER_SECOND;

/** The instant whose wall clock in `zone`, read as if it were UTC, is `wall`. */
function instantAt(wall: number, zone: string): number {
  // The zone's offset from UTC, read at the guess and once more in case the guess crossed a change.
  const guess = wall - offset(wall, zone);
  return wall - offset(guess, zone);
}

/** The first moment of the day after `instant`'s, in `zone`: where a match day ends. */
export const nextMidnight = (instant: number, zone: string) => instantAt(zoneDate(instant, zone) + MS_PER_DAY, zone);

/** `days` calendar days before `instant`, at the same wall clock in `zone`, even across a clock change. */
export const daysBefore = (instant: number, days: number, zone: string) =>
  // The wall clock is to the second: the milliseconds are added back.
  instantAt(wallClock(instant, zone) + (instant % MS_PER_SECOND) - days * MS_PER_DAY, zone);
