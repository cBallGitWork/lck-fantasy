// The series the league page lists in a gameweek, and those of them still to be played or stored: what
// convex/gameweeks/finishWeek.ts waits for before a gameweek turns final (spec/11, Final). And a stored
// series' own listing, which says whether it is over (convex/world/series.ts, `isSeriesOver`).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isSeriesOver, pairKey, sameMatchDay, type PageResult } from "../world/series";
import { sum } from "../../shared/sum";
import { endOf } from "./gameweek";

/** A series the league page lists: its teams' codes, one not known yet null, whether it is over there, and
 *  how many of its games have been won by then. */
export interface ListedInWeek extends PageResult {
  teams: (string | null)[];
  startedAt: number;
}

/** A league page row as `ListedInWeek` has it. */
export const listedOf = ({ teams, startsAt, state, wins = [] }: Doc<"scheduledSeries">): ListedInWeek => ({
  teams: teams ?? [null, null],
  startedAt: startsAt,
  over: state === "stopped",
  gamesWon: sum(wins),
});

/** The series the league page lists in a season, by their scheduled starts from `from` up to `until`. */
async function listedBetween(ctx: QueryCtx, season: Id<"seasons">, from: number, until: number): Promise<ListedInWeek[]> {
  const rows = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", from).lt("startsAt", until))
    .collect();
  return rows.map(listedOf);
}

/** The series the league page lists in a gameweek, by their scheduled starts. */
export const listedInWeek = (ctx: QueryCtx, { season, deadline }: Pick<Doc<"gameweeks">, "season" | "deadline">, next: Pick<Doc<"gameweeks">, "deadline"> | null) =>
  listedBetween(ctx, season, deadline, endOf(next));

/** A stored series' listing: the league page's series of its pair on its match day, null for one the page
 *  never listed. */
export function listingOf(listed: readonly ListedInWeek[], teams: readonly (string | null | undefined)[], startedAt: number | undefined): PageResult | null {
  const [one, other] = teams;
  if (!one || !other || startedAt === undefined) return null;
  const pair = pairKey([one, other]);
  const found = listed.find(({ teams: [first, second], startedAt: startsAt }) => first && second && pairKey([first, second]) === pair && sameMatchDay(startsAt, startedAt));
  return found === undefined ? null : { over: found.over, gamesWon: found.gamesWon };
}

/** The listed series still to be played or stored: each stored series is one listed for its pair, those
 *  left over standing for the ones listed with a team not known. One stored that isn't over there
 *  (`isSeriesOver`: still going on, more games won there than are stored, or level in games) isn't all in. */
export function unplayed(listed: readonly ListedInWeek[], stored: readonly { teams: readonly (string | null)[]; score: readonly number[] }[]): ListedInWeek[] {
  const pairOf = ([one, other]: readonly (string | null)[]) => (one && other ? pairKey([one, other]) : null);
  const left = stored.map(({ teams, score }) => ({ pair: pairOf(teams), score }));
  const named = listed.filter(({ teams }) => pairOf(teams) !== null);
  const unnamed = listed.filter(({ teams }) => pairOf(teams) === null);
  return [...named, ...unnamed].filter(({ teams, over, gamesWon }) => {
    const pair = pairOf(teams);
    const i = pair === null ? left.length - 1 : left.findIndex((one) => one.pair === pair);
    const [played] = i < 0 ? [] : left.splice(i, 1);
    return played === undefined || !isSeriesOver({ score: played.score, listed: { over, gamesWon } });
  });
}
