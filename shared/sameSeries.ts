// When two rows are one series, however each was read: the server's news and the pages' weeks both ask.
import { MS_PER_HOUR, MS_PER_WEEK } from "./time";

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

/** The league page can move a series to a later day once its first games are played (#1171): a stored series
 *  cut short is listed up to this long after its game 1. */
export const SERIES_MOVES_WITHIN_MS = MS_PER_WEEK;

/** Whether a series' games so far leave both sides short of the wins its length needs: a 1-0 in a best of 3
 *  is, a 2-0 isn't. Never with no length known. */
export const isCutShort = (score: readonly number[], bestOf: number | undefined): boolean => bestOf !== undefined && 2 * Math.max(0, ...score) <= bestOf;

interface StoredSeries {
  teams: readonly (string | null)[];
  startedAt: number;
  score: readonly number[];
}

interface ListedSeries {
  teams: readonly (string | null)[];
  startedAt: number;
  bestOf?: number;
}

/** Whether the league page's listing is of a stored series cut short: the same two sides, listed from its
 *  game 1's match day up to `SERIES_MOVES_WITHIN_MS` after, and its stored games short of a win at the
 *  listing's length. Its later games, on whatever day, are that series' (#1171). */
export const listsCutShort = (stored: StoredSeries, listed: ListedSeries): boolean =>
  samePair(stored.teams, listed.teams) &&
  listed.startedAt > stored.startedAt - SAME_SERIES_MS &&
  listed.startedAt - stored.startedAt < SERIES_MOVES_WITHIN_MS &&
  isCutShort(stored.score, listed.bestOf);

/** `listed` with the length of the stored series' own listing, the one in `listings` on its game 1's match day,
 *  where it has one with a length: a series is cut short or over at its own length, so a 2-1 in a best of 3
 *  claims no best of 5 of the same pair days later (#1267). */
export const atOwnLength = <Listed extends ListedSeries>(listings: readonly ListedSeries[], stored: StoredSeries, listed: Listed): Listed => {
  const own = listings.find((one) => isSame(stored, one))?.bestOf;
  return own === undefined ? listed : { ...listed, bestOf: own };
};

/** Whether the league page's listing is a stored series', however many days it was played over: listed from
 *  its game 1's match day to its last game's, or one cut short (`listsCutShort`, #1171). */
export const listsSeries = (stored: StoredSeries & { endedAt?: number }, listed: ListedSeries): boolean =>
  listsCutShort(stored, listed) ||
  (samePair(stored.teams, listed.teams) && listed.startedAt > stored.startedAt - SAME_SERIES_MS && listed.startedAt < (stored.endedAt ?? stored.startedAt) + SAME_SERIES_MS);

/** A stored series' listing on the league page: the one starting about then, else one on a later day it was
 *  played over or moved to (`listsSeries`, #1171). */
export const listingFor = <Listed extends ListedSeries>(listed: readonly Listed[], stored: StoredSeries & { endedAt?: number }): Listed | undefined =>
  listed.find((one) => isSame(stored, one)) ?? listed.find((one) => listsSeries(stored, one));

/** The score of a series the league page has over, which counts before its stats are stored; null until it is
 *  over, while it is level in games, or while neither side has the wins its length needs: a row stopped on
 *  hours at 1-0 in a best of 3 (#1194). */
export function pageScore({ wins, over, bestOf }: { wins?: readonly number[]; over: boolean; bestOf?: number }): [number, number] | null {
  const [one, other] = wins ?? [];
  return over && one !== undefined && other !== undefined && one !== other && !isCutShort([one, other], bestOf) ? [one, other] : null;
}
