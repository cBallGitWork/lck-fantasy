// What the Series page asks first (spec/12, Series page; #515): which gameweek a series' link is in, and its
// two teams' records. Its games are the week's (`playedGames`, `liveGames`, `weekSchedule`), read as Points
// reads them. Open to a visitor, as the page is.
import { v } from "convex/values";
import { isSame, pageScore } from "../../shared/sameSeries";
import type { Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { replayingSeries } from "../feeds/live";
import { withSettings } from "../world/gameweekSettings";
import { findSeason, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { gameweeksOf } from "./gameweek";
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
  if (listed) return { teams: listed.teams ?? [], startsAt: listed.startsAt };
  const game = await ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", id)).unique();
  return game && { teams: [codes.get(game.blue.team), codes.get(game.red.team)], startsAt: game.startedAt };
}

/** A series as a record counts it: its teams' codes, one not known yet null, and the games each has won. */
type Played = { teams: (string | null)[]; score: readonly number[] };

/** A team's record over `played`. One level in games isn't over: its file was read part-way through it. */
const recordOf = (played: readonly Played[], team: string): SeriesRecord => {
  const won = played.flatMap(({ teams, score }) => {
    const at = teams.indexOf(team);
    return at === -1 || score[0] === score[1] ? [] : [score[at]! > score[1 - at]!];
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
    const stored = ended.map(({ _id, teams, score, startedAt, endedAt }) => ({ id: _id, teams: teams.map((team) => codes.get(team) ?? null), score, startedAt: startedAt ?? endedAt }));
    const onPage = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", found.season._id).gte("startsAt", from).lte("startsAt", until)).collect();
    // A series the league page has over counts at once, as on Schedule, though its stats aren't stored yet.
    const unstored = onPage.flatMap(({ teams, startsAt, wins, state }): Played[] => {
      const score = pageScore({ wins, over: state === "stopped" });
      return teams && score && !stored.some((one) => isSame(one, { teams, startedAt: startsAt })) ? [{ teams, score }] : [];
    });
    const played = [...stored.filter(({ id }) => !held.has(id)), ...unstored];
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
