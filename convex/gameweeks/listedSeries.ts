// The series the league page lists in a gameweek, and those of them still to be played or stored: what
// convex/gameweeks/finishWeek.ts waits for before a gameweek turns final (spec/11, Final).
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { pairKey } from "../world/series";
import { sum } from "../../shared/sum";
import { endOf } from "./gameweek";

/** A series the league page lists: its teams' codes, one not known yet null, whether it is over there, and
 *  how many of its games have been won by then. */
export interface ListedInWeek {
  teams: (string | null)[];
  startedAt: number;
  over: boolean;
  gamesWon: number;
}

/** The series the league page lists in a gameweek, by their scheduled starts. */
export async function listedInWeek(ctx: QueryCtx, { season, deadline }: Doc<"gameweeks">, next: Doc<"gameweeks"> | null): Promise<ListedInWeek[]> {
  const rows = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", deadline).lt("startsAt", endOf(next)))
    .collect();
  return rows.map(({ teams, startsAt, state, wins = [] }) => ({ teams: teams ?? [null, null], startedAt: startsAt, over: state === "stopped", gamesWon: sum(wins) }));
}

/** The listed series still to be played or stored: each stored series is one listed for its pair, those
 *  left over standing for the ones listed with a team not known. One the page still has going on, or with
 *  more games won there than are stored, isn't all in: the stats file was read part-way through it. */
export function unplayed(listed: readonly ListedInWeek[], stored: readonly { teams: readonly (string | null)[]; score: readonly number[] }[]): ListedInWeek[] {
  const pairOf = ([one, other]: readonly (string | null)[]) => (one && other ? pairKey([one, other]) : null);
  const left = stored.map(({ teams, score }) => ({ pair: pairOf(teams), games: sum(score) }));
  const named = listed.filter(({ teams }) => pairOf(teams) !== null);
  const unnamed = listed.filter(({ teams }) => pairOf(teams) === null);
  return [...named, ...unnamed].filter(({ teams, over, gamesWon }) => {
    const pair = pairOf(teams);
    const i = pair === null ? left.length - 1 : left.findIndex((one) => one.pair === pair);
    const [played] = i < 0 ? [] : left.splice(i, 1);
    return played === undefined || !over || played.games < gamesWon;
  });
}
