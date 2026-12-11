// One way to show a moment: in the manager's zone with its day, as the Time part draws it.

/** Where there is no zone to show a time in, times show in UTC, as Flol serves more than one region (spec/12, Craig, 9 Dec 2026). */
export const FALLBACK_ZONE = "UTC";

/** Whether this browser knows the zone: a picked zone can stop existing, and a browser can report none. */
const isZone = (zone: string | undefined): zone is string => {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

/** The zone a time shows in: the one given, or UTC where it is empty or no longer exists. */
export const shownZone = (zone: string | undefined) => (isZone(zone) ? zone : FALLBACK_ZONE);

/** The zone the browser reports, or UTC where it reports none or one it doesn't know. */
export const browserZone = () => shownZone(Intl.DateTimeFormat().resolvedOptions().timeZone);

/**
 * A moment in a zone, the one format every screen prints: `Wed 7:45am`; with the date, `Wed 30 Dec 7:45am`;
 * with the date and no time, `Wed 30 Dec`. A zone this browser doesn't know shows UTC. Times are am/pm, lower case, no space, no leading zero (Craig, 19 Nov 2026).
 */
export function momentIn(instant: string | number, zone: string, { date = false, time = true } = {}): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: shownZone(zone),
    weekday: "short",
    day: date ? "numeric" : undefined,
    month: date ? "short" : undefined,
    hour: time ? "numeric" : undefined,
    minute: time ? "2-digit" : undefined,
    hourCycle: "h12",
  }).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const day = date ? `${part("weekday")} ${part("day")} ${part("month")}` : part("weekday");
  return time ? `${day} ${part("hour")}:${part("minute")}${part("dayPeriod").toLowerCase()}` : day;
}

/** An instant as the Time part shows it: in the manager's zone with its day (`Wed 7:45am`). */
export function timeIn(instant: string, zone: string): { local: string } {
  return { local: momentIn(instant, zone) };
}
