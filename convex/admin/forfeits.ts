// A forfeit (#661): the LCK awards a series with no game played, so neither feed has a game for it,
// and an admin enters it. Its coaches score the series' win and loss points with no games, and both
// teams' players played nothing, so the bench comes on for them (spec/05, The coach; spec/01, Auto-subs).
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { gameweeksOf, inFinalGameweek } from "../gameweeks/gameweek";
import { refuse } from "../refusal";
import { competitionByName } from "../world/season";
import { forfeitSeries, pairKey, SAME_MATCH_DAY_MS, sameMatchDay } from "../world/series";
import { teamCodesOf, teamRowsOf } from "../world/teams";
import { requireAdmin } from "./access";
import { playedSeason } from "./seasonReport";

/** Why a forfeit was refused, for the admin page to say. */
export type ForfeitRefusal =
  /** The pair's series that day has a result stored: its games were played, or its forfeit is already entered. */
  | { rule: "seriesIn"; winner: string; loser: string }
  /** Its week is final, so its points never move (spec/11, Final). */
  | { rule: "weekFinal" };

/** The most scheduled series the Corrections tab lists, the earliest first: about three LCK weeks'. */
const SERIES_LISTED = 30;

/** A scheduled series an admin can forfeit: its teams by code, its scheduled start, and how many games it is the best of
 *  where the schedule says. */
export interface ForfeitableSeries {
  matchId: string;
  teams: [string, string];
  startsAt: number;
  bestOf?: number;
}

/** The Corrections tab's forfeits: the season being played, null before the competition has one, and its series with no result yet. */
export interface Forfeits {
  season: string | null;
  series: ForfeitableSeries[];
  /** Whether the schedule holds more after the last one read. */
  more: boolean;
}

/** The season's scheduled series that can be forfeited: from its first week not final on, both teams known, with no result stored. */
export const forfeits = query({
  args: { competition: v.string() },
  handler: async (ctx, { competition }): Promise<Forfeits> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) return { season: null, series: [], more: false };
    const label = `${competition} ${season.year}`;
    const firstOpen = (await gameweeksOf(ctx, season._id)).find((gameweek) => gameweek.state !== "final");
    if (firstOpen === undefined) return { season: label, series: [], more: false };
    const read = await ctx.db
      .query("scheduledSeries")
      .withIndex("by_season", (q) => q.eq("season", season._id).gte("startsAt", firstOpen.deadline))
      .take(SERIES_LISTED + 1);
    const listed = read.slice(0, SERIES_LISTED);
    const last = listed.at(-1);
    if (last === undefined) return { season: label, series: [], more: false };
    const stored = await storedPairs(ctx, competition, firstOpen.deadline, last.startsAt + SAME_MATCH_DAY_MS);
    const series = listed.flatMap(({ matchId, teams = [], startsAt, bestOf }): ForfeitableSeries[] => {
      const [one, other] = teams;
      if (!one || !other) return [];
      const pair = pairKey([one, other]);
      if (stored.some((held) => held.pair === pair && sameMatchDay(held.startedAt, startsAt))) return [];
      return [{ matchId, teams: [one, other], startsAt, bestOf }];
    });
    return { season: label, series, more: read.length > listed.length };
  },
});

/** The competition's stored series that started after `from` and before `to`, each as its pair of codes. */
async function storedPairs(ctx: QueryCtx, competition: string, from: number, to: number): Promise<{ pair: string; startedAt: number }[]> {
  const codes = await teamCodesOf(ctx, competition);
  const rows = await ctx.db.query("series").withIndex("by_startedAt", (q) => q.gt("startedAt", from).lt("startedAt", to)).collect();
  return rows.flatMap(({ teams: [one, other], startedAt }) => {
    const pair = [codes.get(one!), codes.get(other!)] as const;
    return pair[0] && pair[1] ? [{ pair: pairKey([pair[0], pair[1]]), startedAt: startedAt! }] : [];
  });
}

/** An admin enters a forfeit: `winner` given the series `winnerGames` to 0 over `loser`, by team
 *  code, at the series' scheduled start. Returns the stored series. */
export const enterForfeit = mutation({
  args: { competition: v.string(), winner: v.string(), loser: v.string(), winnerGames: v.number(), at: v.number() },
  handler: async (ctx, { competition, winner, loser, winnerGames, at }): Promise<Id<"series">> => {
    await requireAdmin(ctx);
    const { score, endedAt } = forfeitSeries(winner, loser, winnerGames, at);
    const rows = await teamRowsOf(ctx, competition, [winner, loser]);
    const teams = [rows.get(winner)!, rows.get(loser)!];
    const sameDay = await storedPairs(ctx, competition, at - SAME_MATCH_DAY_MS, at + SAME_MATCH_DAY_MS);
    if (sameDay.some(({ pair }) => pair === pairKey([winner, loser]))) throw refuse<ForfeitRefusal>({ rule: "seriesIn", winner, loser });
    const home = await competitionByName(ctx, competition);
    if (home !== null && (await inFinalGameweek(ctx, home._id))(at)) throw refuse<ForfeitRefusal>({ rule: "weekFinal" });
    return ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score, endedAt, settledStatsIn: true, waiting: [] });
  },
});
