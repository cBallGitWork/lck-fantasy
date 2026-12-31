// One way to show a moment: in the manager's zone with its day, as the Time part draws it.
import { isZone } from "../../../shared/zone";

/** Where there is no zone to show a time in, times show in UTC, as Flol serves more than one region (spec/12, Craig, 9 Dec 2026). */
export const FALLBACK_ZONE = "UTC";

/** The zone a time shows in: the one given, or UTC where it is empty or no longer exists. */
export const shownZone = (zone: string | undefined) => (isZone(zone) ? zone : FALLBACK_ZONE);

/** The zone the browser reports, or UTC where it reports none or one it doesn't know. */
export const browserZone = () => shownZone(Intl.DateTimeFormat().resolvedOptions().timeZone);

/** Every zone this browser knows, A to Z, as Settings offers them (spec/12, Settings). */
export const knownZones = () => Intl.supportedValuesOf("timeZone");

/**
 * A moment in a zone, the one format every screen prints: `Wed 30 Dec 7:45am`, the day always with its date (spec/12,
 * Craig, 31 Dec 2026). With no time, `Wed 30 Dec`; the time alone, beside its day, `7:45am`; its day in full,
 * `Wednesday 30 Dec`. A zone this browser doesn't know shows UTC. Times are am/pm, lower case, no space, no leading zero (Craig, 19 Nov 2026).
 */
export function momentIn(instant: string | number, zone: string, { time = true, day: withDay = true, long = false } = {}): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: shownZone(zone),
    weekday: long ? "long" : "short",
    day: "numeric",
    month: "short",
    hour: time ? "numeric" : undefined,
    minute: time ? "2-digit" : undefined,
    hourCycle: "h12",
  }).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const day = `${part("weekday")} ${part("day")} ${part("month")}`;
  const clock = `${part("hour")}:${part("minute")}${part("dayPeriod").toLowerCase()}`;
  return [withDay && day, time && clock].filter(Boolean).join(" ");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A day in a row of players, for space: `Wed 20 Jan` is `20/01` (Craig, 31 Dec 2026). Words that aren't one day stay as they are. */
export function dayInRow(day: string): string {
  const [, date, month] = /^[A-Z][a-z]{2} (\d{1,2}) ([A-Z][a-z]{2})[a-z]*$/.exec(day) ?? [];
  if (!date || !month || !MONTHS.includes(month)) return day;
  return [Number(date), MONTHS.indexOf(month) + 1].map((n) => String(n).padStart(2, "0")).join("/");
}

/** An instant as the Time part shows it: in the manager's zone with its day (`Wed 30 Dec 7:45am`). */
export function timeIn(instant: string, zone: string): { local: string } {
  return { local: momentIn(instant, zone) };
}

/** The time left to a moment, in whole minutes. */
export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
}

/** A number of minutes as days, hours and minutes. */
export const countdownOf = (minutes: number): Countdown => ({ days: Math.floor(minutes / 1440), hours: Math.floor((minutes % 1440) / 60), minutes: minutes % 60 });

/** A countdown's figures, each with its unit; days only while there are any. */
export const countdownFigures = ({ days, hours, minutes }: Countdown) => [{ n: days, unit: "d" }, { n: hours, unit: "h" }, { n: minutes, unit: "m" }].slice(days > 0 ? 0 : 1);

/** A countdown in words: `9h 45m`, with days when there are any: `3d 19h 35m`. */
export const countdownText = (countdown: Countdown) => countdownFigures(countdown).map(({ n, unit }) => `${n}${unit}`).join(" ");

/** The figures of a countdown a page holds in `countdownText`'s words, as `countdownFigures` gives them; none where it has no words. */
export const countdownFiguresIn = (words: string) =>
  words
    .split(" ")
    .filter(Boolean)
    .map((part) => ({ n: Number(part.slice(0, -1)), unit: part.slice(-1) }));
