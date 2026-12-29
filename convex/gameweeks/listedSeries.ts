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

/** The series the league page lists in a season, by their scheduled starts from `from` up to `until`. */
async function listedBetween(ctx: QueryCtx, season: Id<"seasons">, from: number, until: number): Promise<ListedInWeek[]> {
  const rows = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", from).lt("startsAt", until))
    .collect();
  return rows.map(listedOf);
}

/** The listings a gameweek's stored series are looked up in (`listingOf`): the week's, and those up to
 *  `SERIES_MOVES_WITHIN_MS` after it, as a series halted part-way may be listed again in the next week (#1194). */
export const listingsOfWeek = (ctx: QueryCtx, { season, deadline }: Pick<Doc<"gameweeks">, "season" | "deadline">, next: Pick<Doc<"gameweeks">, "deadline"> | null) =>
  listedBetween(ctx, season, deadline, endOf(next) + SERIES_MOVES_WITHIN_MS);

/** A gameweek's `listings` (`listingsOfWeek`), and the series the league page lists in it by their
 *  scheduled starts (`inWeek`): but for one a series stored in an earlier week is listed by (`listsSeries`),
 *  which stays in game 1's week, wherever the page has moved the rest of it (#1194). */
export async function listedInWeek(
  ctx: QueryCtx,
  week: Pick<Doc<"gameweeks">, "season" | "deadline">,
  next: Pick<Doc<"gameweeks">, "deadline"> | null,
  codes: ReadonlyMap<Id<"teams">, string>,
): Promise<{ listings: ListedInWeek[]; inWeek: ListedInWeek[] }> {
  const listings = await listingsOfWeek(ctx, week, next);
  return { listings, inWeek: await notEarlierWeeks(ctx, week, listings, listings.filter(({ startedAt }) => startedAt < endOf(next)), codes) };
}

/** `inWeek` but for those listings a series stored in the week before `deadline` is listed by, each judged at
 *  its own listing's length (`atOwnLength`, #1267): `listings` and the week's before hold its own. */
async function notEarlierWeeks(
  ctx: QueryCtx,
  { season, deadline }: Pick<Doc<"gameweeks">, "season" | "deadline">,
  listings: readonly ListedInWeek[],
  inWeek: ListedInWeek[],
  codes: ReadonlyMap<Id<"teams">, string>,
): Promise<ListedInWeek[]> {
  if (inWeek.length === 0) return inWeek;
  const from = deadline - SERIES_MOVES_WITHIN_MS;
  const before = await ctx.db
    .query("series")
    .withIndex("by_startedAt", (q) => q.gte("startedAt", from).lt("startedAt", deadline))
    .collect();
  const earlier = before.flatMap(({ teams, startedAt, endedAt, score }) => {
    const [one, other] = teams.map((team) => codes.get(team));
    return one && other && startedAt !== undefined ? [{ teams: [one, other], startedAt, endedAt, score }] : [];
  });
  if (earlier.length === 0) return inWeek;
  const own = [...(await listedBetween(ctx, season, sameSeriesWindow(from).from, deadline)), ...listings];
  return inWeek.filter((listing) => !earlier.some((stored) => listsSeries(stored, atOwnLength(own, stored, listing))));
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
