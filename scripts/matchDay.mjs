// Whether a region is on a match day, so a release to the live site can wait (scripts/release-check.mjs).

/** How long after its start a series not marked over still counts as being played. */
const PLAYING_MS = 12 * 60 * 60 * 1000;

/** The series that make `now` a match day in `timeZone`: any that starts on that calendar day, and one from the
 *  night before that is still being played. */
export function seriesHoldingRelease(series, now, timeZone) {
  const calendar = new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "short" });
  const today = calendar.format(now);
  return series.filter(
    ({ startsAt, over }) => calendar.format(startsAt) === today || (over === false && startsAt < now && now - startsAt < PLAYING_MS),
  );
}
