// When two rows are one series, however each was read: the server's news and the pages' weeks both ask.
import { MS_PER_HOUR } from "./time";

/** A pair can meet twice in a week, never twice this close: a stored series and a read one of the same two
 *  teams that start within it are one. */
const SAME_SERIES_MS = 12 * MS_PER_HOUR;

/** The same two sides, in either order. */
export const samePair = (a: readonly (string | null)[], b: readonly (string | null)[]) => a.length === b.length && a.every((team) => b.includes(team));

/** Whether two rows are one series: the same two sides, starting within `SAME_SERIES_MS`. */
export const isSame = (one: { teams: readonly (string | null)[]; startedAt: number }, other: { teams: readonly (string | null)[]; startedAt: number }) =>
  samePair(one.teams, other.teams) && Math.abs(one.startedAt - other.startedAt) < SAME_SERIES_MS;

/** The start times a series starting at `at` may be stored under. */
export const sameSeriesWindow = (at: number) => ({ from: at - SAME_SERIES_MS, to: at + SAME_SERIES_MS });

/** The score of a series the league page has over, which counts before its stats are stored; null until it is over, or while it is level in games. */
export function pageScore({ wins, over }: { wins?: readonly number[]; over: boolean }): [number, number] | null {
  const [one, other] = wins ?? [];
  return over && one !== undefined && other !== undefined && one !== other ? [one, other] : null;
}
