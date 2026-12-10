// A time zone's calendar, read once: an instant's wall clock and date in a zone, and where its day ends.
import { MS_PER_DAY, MS_PER_SECOND } from "./time";

/** `instant`'s wall clock in `zone`, read as if it were UTC, to the second. */
function wallClock(instant: number, zone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
}

/** `instant`'s date in `zone`, as that date's UTC midnight. */
export const zoneDate = (instant: number, zone: string) => {
  const wall = wallClock(instant, zone);
  return wall - (((wall % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);
};

/** `instant`'s year in `zone`: 00:30 KST on 1 January is the new year, though UTC is still on the old
 *  (spec/10, Craig, 9 Dec 2026). */
export const zoneYear = (instant: number, zone: string) => new Date(zoneDate(instant, zone)).getUTCFullYear();

/** How far `zone`'s wall clock runs ahead of UTC at `instant`, in ms. */
const offset = (instant: number, zone: string) => wallClock(instant, zone) - Math.floor(instant / MS_PER_SECOND) * MS_PER_SECOND;

/** The first moment of the day after `instant`'s, in `zone`: where a match day ends. */
export function nextMidnight(instant: number, zone: string): number {
  const midnightAsUtc = zoneDate(instant, zone) + MS_PER_DAY;
  // The zone's offset from UTC, read at the guess and once more in case the guess crossed a change.
  const guess = midnightAsUtc - offset(midnightAsUtc, zone);
  return midnightAsUtc - offset(guess, zone);
}
