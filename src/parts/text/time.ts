// One way to show a moment: in the manager's zone with its day, as the Time part draws it.
import { MS_PER_WEEK } from "../../../shared/time";
import { isZone } from "../../../shared/zone";

/** Where there is no zone to show a time in, times show in UTC, as Flol serves more than one region (spec/12, Craig, 9 Dec 2026). */
export const FALLBACK_ZONE = "UTC";

/** The zone a time shows in: the one given, or UTC where it is empty or no longer exists. */
export const shownZone = (zone: string | undefined) => (isZone(zone) ? zone : FALLBACK_ZONE);

/** The zone the browser reports, or UTC where it reports none or one it doesn't know. */
export const browserZone = () => shownZone(Intl.DateTimeFormat().resolvedOptions().timeZone);

/** Every zone this browser knows, A to Z, as Settings offers them (spec/12, Settings). */
export const knownZones = () => Intl.supportedValuesOf("timeZone");

/** `momentIn`'s date in a line, `30 Dec 7:45am`: as a line says when something opens. */
export const IN_A_LINE = { date: true, dayName: false } as const;

/**
 * A moment in a zone, the one format every screen prints: `Wed 7:45am`; with the date, `Wed 30 Dec 7:45am`;
 * with the date and no time, `Wed 30 Dec`; with `dayName` off, `30 Dec 7:45am`, as a date in a line reads (spec/12, Craig, 23 Dec 2026); the time alone, beside its day, `7:45am`; its day in full, `Wednesday`. A zone this browser doesn't know shows UTC. Times are am/pm, lower case, no space, no leading zero (Craig, 19 Nov 2026).
 */
export function momentIn(instant: string | number, zone: string, { date = false, time = true, day: named = true, dayName = true, long = false } = {}): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: shownZone(zone),
    weekday: long ? "long" : "short",
    day: date ? "numeric" : undefined,
    month: date ? "short" : undefined,
    hour: time ? "numeric" : undefined,
    minute: time ? "2-digit" : undefined,
    hourCycle: "h12",
  }).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const day = date ? [dayName && part("weekday"), part("day"), part("month")].filter(Boolean).join(" ") : part("weekday");
  const clock = time && `${part("hour")}:${part("minute")}${part("dayPeriod").toLowerCase()}`;
  return [named && day, clock].filter(Boolean).join(" ");
}

/** A deadline as a page shows it: `Fri 3:45pm`; a week or more past `now`, `15 Jan 3:45pm`, as its day alone would be this week's. */
export const deadlineIn = (deadline: number, zone: string, now: number) => momentIn(deadline, zone, deadline - now >= MS_PER_WEEK ? IN_A_LINE : {});

/** An instant as the Time part shows it: in the manager's zone with its day (`Wed 7:45am`). */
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
