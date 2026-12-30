// The series the league page lists in a gameweek, and those of them still to be played or stored: what
// convex/gameweeks/finishWeek.ts waits for before a gameweek turns final (spec/11, Final). And a stored
// series' own listing, which says whether it is over (convex/world/series.ts, `isSeriesOver`).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isSeriesOver, pairKey, SAME_MATCH_DAY_MS, sameMatchDay, type PageResult, type SeriesListing } from "../world/series";
import { competitionByName, findSeason } from "../world/season";
import { zoneYear } from "../../shared/zone";
import { teamCodesOf } from "../world/teams";
import { atOwnLength, listsSeries, sameSeriesWindow, SERIES_MOVES_WITHIN_MS } from "../../shared/sameSeries";
import { sum } from "../../shared/sum";
import { endOf } from "./gameweek";

/** A series the league page lists: its teams' codes, one not known yet null, whether it is over there, how
 *  many of its games have been won by then, and its length. */
export interface ListedInWeek extends PageResult {
  teams: (string | null)[];
  startedAt: number;
}

/** A league page row as `ListedInWeek` has it. */
export const listedOf = ({ teams, startsAt, bestOf, state, wins = [] }: Doc<"scheduledSeries">): ListedInWeek => ({
  teams: teams ?? [null, null],
  startedAt: startsAt,
  bestOf,
  over: state === "stopped",
  gamesWon: sum(wins),
});

/** The league page's rows with both teams known, each with its start as `listingFor` reads it. */
export const namedListings = (rows: readonly Doc<"scheduledSeries">[]) => rows.flatMap((one) => (one.teams ? [{ ...one, teams: one.teams, startedAt: one.startsAt }] : []));

type Row = Doc<"scheduledSeries">;
type Week = Pick<Doc<"gameweeks">, "season" | "deadline">;
type Next = Pick<Doc<"gameweeks">, "deadline"> | null;
type Codes = ReadonlyMap<Id<"teams">, string>;

/** The league page's rows in a season, by their scheduled starts from `from` up to `until`. */
const rowsBetween = (ctx: QueryCtx, season: Id<"seasons">, from: number, until: number): Promise<Row[]> =>
  ctx.db
    .query("scheduledSeries")
    .withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", from).lt("startsAt", until))
    .collect();

/** The rows a gameweek's stored series are looked up in (`listingOf`): the week's, those up to
 *  `SERIES_MOVES_WITHIN_MS` after it, as a series halted part-way may be listed again in the next week (#1194),
 *  and those whose game 1 was played in it, however far on the page has moved them (`playedFrom`, #1270). */
async function rowsOfWeek(ctx: QueryCtx, { season, deadline }: Week, next: Next): Promise<Row[]> {
  const end = endOf(next);
  const rows = await rowsBetween(ctx, season, deadline, end + SERIES_MOVES_WITHIN_MS);
  const kept = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_playedFrom", (q) => q.eq("season", season).gte("playedFrom", deadline).lt("playedFrom", end))
    .collect();
  const read = new Set(rows.map(({ _id }) => _id));
  return [...rows, ...kept.filter(({ _id }) => !read.has(_id))];
}

/** `rowsOfWeek` as `ListedInWeek`s. */
export const listingsOfWeek = async (ctx: QueryCtx, week: Week, next: Next) => (await rowsOfWeek(ctx, week, next)).map(listedOf);

/** For a league page row, the start of the series stored from `from` up to `until` it is listed by (`listsSeries`),
 *  judged at its own listing's length (`atOwnLength`, #1267), else undefined: that series' rest, which stays in game
 *  1's week wherever the page has moved it (#1194). Its own listing is one from its match day up to `until`, or in `later`. */
async function storedListedBy(ctx: QueryCtx, season: Id<"seasons">, codes: Codes, from: number, until: number, later: readonly Row[]): Promise<(row: Row) => number | undefined> {
  const before = await ctx.db
    .query("series")
    .withIndex("by_startedAt", (q) => q.gte("startedAt", from).lt("startedAt", until))
    .collect();
  const stored = before.flatMap(({ teams, startedAt, endedAt, score }) => {
    const [one, other] = teams.map((team) => codes.get(team));
    return one && other && startedAt !== undefined ? [{ teams: [one, other], startedAt, endedAt, score }] : [];
  });
  if (stored.length === 0) return () => undefined;
  const own = [...(await rowsBetween(ctx, season, sameSeriesWindow(from).from, until)), ...later].map(listedOf);
  return (row) => stored.find((one) => listsSeries(one, atOwnLength(own, one, listedOf(row))))?.startedAt;
}

/** A gameweek's rows (`rowsOfWeek`); `inWeek`, those whose game 1 was played in it (`playedFrom`, #1270), and those
 *  with none kept the league page lists in it by their scheduled starts but for one a series stored in an earlier week
 *  is listed by; and `gained`, those with none kept after it a series stored in it is listed by. */
async function weekRows(ctx: QueryCtx, week: Week, next: Next, codes: Codes) {
  const { season, deadline } = week;
  const end = endOf(next);
  const rows = await rowsOfWeek(ctx, week, next);
  const unkept = rows.filter(({ playedFrom }) => playedFrom === undefined);
  const own = unkept.filter(({ startsAt }) => startsAt < end);
  const after = unkept.filter(({ startsAt }) => startsAt >= end);
  const earlier = own.length === 0 ? () => undefined : await storedListedBy(ctx, season, codes, deadline - SERIES_MOVES_WITHIN_MS, deadline, rows);
  const ours = after.length === 0 ? () => undefined : await storedListedBy(ctx, season, codes, deadline, end, rows);
  const isOwn = (row: Row) => (row.playedFrom === undefined ? row.startsAt < end && earlier(row) === undefined : row.playedFrom >= deadline && row.playedFrom < end);
  return { rows, inWeek: rows.filter(isOwn), gained: after.filter((row) => ours(row) !== undefined) };
}

/** A gameweek's `listings` (`listingsOfWeek`), and the series the league page lists in it (`inWeek`, `weekRows`). */
export async function listedInWeek(ctx: QueryCtx, week: Week, next: Next, codes: Codes): Promise<{ listings: ListedInWeek[]; inWeek: ListedInWeek[] }> {
  const { rows, inWeek } = await weekRows(ctx, week, next, codes);
  return { listings: rows.map(listedOf), inWeek: inWeek.map(listedOf) };
}

/** The rows a gameweek's schedule and live games show, as a series counts in game 1's week (#1261): `shown`, its own
 *  (`inWeek`) and those it gained; and `left`, those listed in it that are an earlier week's series. */
export async function shownInWeek(ctx: QueryCtx, week: Week, next: Next, codes: Codes): Promise<{ shown: Row[]; left: Row[] }> {
  const { rows, inWeek, gained } = await weekRows(ctx, week, next, codes);
  const end = endOf(next);
  return { shown: [...inWeek, ...gained], left: rows.filter((row) => row.startsAt < end && !inWeek.includes(row)) };
}

/** The start of the series of an earlier week than `week` that a row listed in it is (`weekRows`): its kept game 1
 *  (`playedFrom`, #1270), or the series stored then it is listed by; else undefined. The row's link opens that week. */
export async function earlierStart(ctx: QueryCtx, { season, deadline }: Week, codes: Codes, row: Row): Promise<number | undefined> {
  if (row.playedFrom !== undefined) return row.playedFrom < deadline ? row.playedFrom : undefined;
  return (await storedListedBy(ctx, season, codes, deadline - SERIES_MOVES_WITHIN_MS, deadline, [row]))(row);
}

/** A stored series' listing: the league page's series of its pair on its match day, or else one on a later
 *  day it was played over or moved to (`listsSeries`, #1171); null for one the page never listed. */
export function listingOf(
  listed: readonly ListedInWeek[],
  { teams, startedAt, endedAt, score }: { teams: readonly (string | null | undefined)[]; startedAt: number | undefined; endedAt: number; score: readonly number[] },
): PageResult | null {
  const [one, other] = teams;
  if (!one || !other || startedAt === undefined) return null;
  const pair = pairKey([one, other]);
  const found =
    listed.find(({ teams: [first, second], startedAt: startsAt }) => first && second && pairKey([first, second]) === pair && sameMatchDay(startsAt, startedAt)) ??
    listed.find((listing) => listsSeries({ teams: [one, other], startedAt, endedAt, score }, listing));
  return found === undefined ? null : { over: found.over, gamesWon: found.gamesWon, bestOf: found.bestOf };
}

/** The listed series still to be played or stored: each stored series is one listed for its pair, those
 *  left over standing for the ones listed with a team not known. One stored that isn't over there
 *  (`isSeriesOver`: still going on, more games won there than are stored, or level in games) isn't all in. */
export function unplayed(listed: readonly ListedInWeek[], stored: readonly { teams: readonly (string | null)[]; score: readonly number[] }[]): ListedInWeek[] {
  const pairOf = ([one, other]: readonly (string | null)[]) => (one && other ? pairKey([one, other]) : null);
  const left = stored.map(({ teams, score }) => ({ pair: pairOf(teams), score }));
  const named = listed.filter(({ teams }) => pairOf(teams) !== null);
  const unnamed = listed.filter(({ teams }) => pairOf(teams) === null);
  return [...named, ...unnamed].filter(({ teams, over, gamesWon, bestOf }) => {
    const pair = pairOf(teams);
    const i = pair === null ? left.length - 1 : left.findIndex((one) => one.pair === pair);
    const [played] = i < 0 ? [] : left.splice(i, 1);
    return played === undefined || !isSeriesOver({ score: played.score, listed: { over, gamesWon, bestOf } });
  });
}

/** The latest game 1 start the league page kept for `teams`' series (`playedFrom`, #1270) in the week before `before`,
 *  else undefined: a later game of a halted series counts in that week, with no game 1 stored yet (#1271). */
export async function keptGameOne(ctx: QueryCtx, league: string, teams: readonly [Id<"teams">, Id<"teams">], before: number): Promise<number | undefined> {
  // A data gap below leaves the game judged by its own start, so it says so rather than pass unseen (PHILOSOPHY).
  const gap = (what: string) => (console.warn(`A later game at ${new Date(before).toISOString()} has ${what}, so it is frozen by its own week, not game 1's.`), undefined);
  const zone = (await competitionByName(ctx, league))?.timeZone;
  if (zone === undefined) return gap(`no competition ${league}`);
  const found = await findSeason(ctx, league, zoneYear(before, zone));
  if (found === null) return gap(`no ${league} season`);
  const codes = await teamCodesOf(ctx, league);
  const [one, other] = teams.map((team) => codes.get(team));
  if (one === undefined || other === undefined) return gap(`a team with no ${league} code`);
  const pair = pairKey([one, other]);
  const rows = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_playedFrom", (q) => q.eq("season", found.season._id).gt("playedFrom", before - SERIES_MOVES_WITHIN_MS).lt("playedFrom", before))
    .collect();
  const ours = rows.filter(({ teams: listed }) => listed?.[0] && listed[1] && pairKey([listed[0], listed[1]]) === pair);
  return ours.at(-1)?.playedFrom;
}

/** The league page's listings of each unplaced game's pair, from a week before it to its match day, their
 *  teams as its games name them, for `groupSeries` (#1171): a listing with a team not known yet names no pair. A
 *  game's listings are its season's, the year it was played on the competition's clock (spec/10). */
export async function pairListings(ctx: QueryCtx, league: string, unplaced: readonly Pick<Doc<"games">, "startedAt" | "blue" | "red">[]): Promise<SeriesListing[]> {
  const zone = (await competitionByName(ctx, league))?.timeZone;
  if (zone === undefined) return []; // no such region on this site, so no league page listed it
  const codes = await teamCodesOf(ctx, league);
  const listings: SeriesListing[] = [];
  for (const { startedAt, blue, red } of unplaced) {
    const found = await findSeason(ctx, league, zoneYear(startedAt, zone));
    if (found === null) continue;
    const byCode = new Map([blue.team, red.team].map((team) => [codes.get(team), team]));
    const rows = await ctx.db
      .query("scheduledSeries")
      .withIndex("by_season", (q) => q.eq("season", found.season._id).gt("startsAt", startedAt - SERIES_MOVES_WITHIN_MS).lt("startsAt", startedAt + SAME_MATCH_DAY_MS))
      .collect();
    for (const { teams = [], startsAt, bestOf } of rows) {
      const ids = teams.flatMap((code) => (code === null ? [] : (byCode.get(code) ?? [])));
      if (ids.length === 2 && ids[0] !== ids[1]) listings.push({ teams: ids, startedAt: startsAt, bestOf });
    }
  }
  return listings;
}
