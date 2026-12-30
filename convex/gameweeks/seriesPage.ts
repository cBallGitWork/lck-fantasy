// What the Series page asks first (spec/12, Series page; #515): which gameweek a series' link is in, and its
// two teams' records. Its games are the week's (`playedGames`, `liveGames`, `weekSchedule`), read as Points
// reads them. Open to a visitor, as the page is.
import { v } from "convex/values";
import { listingFor, pageScore, SERIES_MOVES_WITHIN_MS } from "../../shared/sameSeries";
import type { Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { replayingSeries } from "../feeds/live";
import { withSettings } from "../world/gameweekSettings";
import { findSeason, seasonArgs } from "../world/season";
import { isSeriesOver, SAME_MATCH_DAY_MS } from "../world/series";
import { teamCodesOf } from "../world/teams";
import { gameweeksOf } from "./gameweek";
import { earlierStart, listedOf, listingOf, namedListings } from "./listedSeries";
import { scoringRulesOf } from "./weekPoints";

/** Series won and lost so far in the split. */
export type SeriesRecord = [number, number];

export interface SeriesPlace {
  gameweek: number;
  split: number;
  teams: [string, string];
  startsAt: number;
  records: [SeriesRecord, SeriesRecord];
  rules: { bestGames: number };
}

type Codes = ReadonlyMap<Id<"teams">, string>;

/** A series by the id its links carry: a stored one's, lolesports.com's match id, or, for one the sim hasn't
 *  reached, its first game's. So a link opened before the series still opens once it is stored. */
async function startOf(ctx: QueryCtx, id: string, codes: Codes): Promise<{ teams: (string | null | undefined)[]; startsAt: number } | null> {
  const stored = ctx.db.normalizeId("series", id);
  const series = stored && (await ctx.db.get(stored));
  if (series) {
    const startsAt = series.forfeitAt ?? (series.firstGame && (await ctx.db.get(series.firstGame))?.startedAt);
    return startsAt === undefined ? null : { teams: series.teams.map((team) => codes.get(team)), startsAt };
  }
  const listed = await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", id)).unique();
  if (listed) {
    // A listing of a series stored in an earlier week is that series' rest, so its link opens there (#1261).
    const week = (await gameweeksOf(ctx, listed.season)).filter((one) => one.deadline <= listed.startsAt).at(-1);
    return { teams: listed.teams ?? [], startsAt: (week && (await earlierStart(ctx, week, codes, listed))) ?? listed.startsAt };
  }
  const game = await ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", id)).unique();
  return game && { teams: [codes.get(game.blue.team), codes.get(game.red.team)], startsAt: game.startedAt };
}

/** A series as a record counts it, once over: its teams' codes, one not known yet null, and the games each has won. */
type Played = { teams: (string | null)[]; score: readonly number[] };

/** A team's record over `played`. */
const recordOf = (played: readonly Played[], team: string): SeriesRecord => {
  const won = played.flatMap(({ teams, score }) => {
    const at = teams.indexOf(team);
    return at === -1 ? [] : [score[at]! > score[1 - at]!];
  });
  return [won.filter(Boolean).length, won.filter((one) => !one).length];
};

/** Null for no series of this season's, or one whose teams aren't both known yet. */
export const seriesPlace = query({
  args: { ...seasonArgs, series: v.string() },
  handler: async (ctx, { competition: name, year, series }): Promise<SeriesPlace | null> => {
    const found = await findSeason(ctx, name, year);
    if (found === null) return null;
    const codes = await teamCodesOf(ctx, name);
    const start = await startOf(ctx, series, codes);
    const [first, second] = start?.teams ?? [];
    if (!start || !first || !second) return null;
    const gameweeks = await gameweeksOf(ctx, found.season._id);
    const row = gameweeks.filter((one) => one.deadline <= start.startsAt).at(-1);
    if (row === undefined) return null;
    const from = gameweeks.find((one) => one.split === row.split)!.deadline;
    // Up to now, or to the next split's start for one that is over: a split's series, small rows, about a hundred a league.
    const next = gameweeks.find((one) => one.split > row.split)?.deadline ?? Infinity;
    const until = Math.min(await now(ctx), next);
    const ended = await ctx.db.query("series").withIndex("by_endedAt", (q) => q.gte("endedAt", from).lte("endedAt", until)).collect();
    const held = await replayingSeries(ctx);
    // A series' listing starts on its match day, so up to that long before the split's first series, and one
    // halted part-way may be listed again up to `SERIES_MOVES_WITHIN_MS` later (#1264).
    const onPage = await ctx.db
      .query("scheduledSeries")
      .withIndex("by_season", (q) => q.eq("season", found.season._id).gte("startsAt", from - SAME_MATCH_DAY_MS).lte("startsAt", until + SERIES_MOVES_WITHIN_MS))
      .collect();
    const listed = onPage.map(listedOf);
    const stored = ended.map((one) => {
      const teams = one.teams.map((team) => codes.get(team) ?? null);
      const startedAt = one.startedAt ?? one.endedAt;
      const isHeld = held.has(one._id);
      return { teams, score: one.score, startedAt, endedAt: one.endedAt, isHeld, over: !isHeld && isSeriesOver({ ...one, listed: listingOf(listed, { ...one, teams, startedAt }) }) };
    });
    // A series the league page has over counts at once, as on Schedule, though its stats aren't all stored yet;
    // one stored is its listing's, though on a later day it was played over or moved to (#1171).
    const pageRows = namedListings(onPage);
    const counted = new Set(stored.filter((one) => one.over || one.isHeld).map((one) => listingFor(pageRows, one)));
    const unstored = pageRows.flatMap((one): Played[] => {
      const score = one.startsAt >= from && one.startsAt <= until && pageScore({ wins: one.wins, over: one.state === "stopped", bestOf: one.bestOf });
      return score && !counted.has(one) ? [{ teams: one.teams, score }] : [];
    });
    const played = [...stored.filter(({ over }) => over), ...unstored];
    return {
      gameweek: row.number,
      split: row.split,
      teams: [first, second],
      startsAt: start.startsAt,
      records: [recordOf(played, first), recordOf(played, second)],
      rules: { bestGames: scoringRulesOf((await withSettings(ctx, found.season, row)).runsUnder.settings).series.bestGames },
    };
  },
});
