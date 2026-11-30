// Points from stored games (#503): a finished series' `You · Average` line (spec/12, Series page),
// and Points' breakdown, week Average and average Captain (spec/12, Points), all from one read, each
// pick's games in a stored series (convex/stats/storedSeries.ts), scored by the season's stored table.
// Final, stored games only: live points are #34's.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalQuery, type QueryCtx } from "../_generated/server";
import { gameweekOf } from "../leagues/store";
import { storedSeriesGames } from "../stats/storedSeries";
import type { PlayedBuff } from "../squads/buffs";
import { allPicks, pickKey, pickKeysOf, playerKey, type Squad } from "../squads/squad";
import { pickOfPrice, pricedPickOf } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { seriesLine, type SeriesLine } from "./seriesLine";
import { weekAverages } from "./weekAverage";
import { pickSeriesPoints, pickWeekPoints, scoreWeek, scoringRulesOf, type ManagerWeek, type PickSeries, type ScoringRules, type WeekGames } from "./weekPoints";

/** The gameweek a series is played in: the last whose deadline its game 1 started after. */
async function gameweekOfSeries(ctx: QueryCtx, season: Id<"seasons">, series: Doc<"series">): Promise<number> {
  const first = await ctx.db.get(series.firstGame);
  if (first === null) throw new Error(`Series ${series._id} has lost its game 1.`);
  const gameweeks = await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect();
  const before = gameweeks.filter((gameweek) => gameweek.deadline <= first.startedAt);
  if (before.length === 0) throw new Error(`Series ${series._id} started before season ${season}'s first deadline.`);
  return Math.max(...before.map((gameweek) => gameweek.number));
}

/** The competition's series in a gameweek: each whose game 1 started from its deadline to the next. */
async function seriesInGameweek(ctx: QueryCtx, { season, number, deadline }: Doc<"gameweeks">, codes: ReadonlyMap<Id<"teams">, string>): Promise<Doc<"series">[]> {
  const next = await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", number + 1)).unique();
  const games = await ctx.db
    .query("games")
    .withIndex("by_startedAt", (q) => q.gte("startedAt", deadline).lt("startedAt", next?.deadline ?? Number.POSITIVE_INFINITY))
    .collect();
  const found: Doc<"series">[] = [];
  for (const game of games) {
    if (game.gameNumber !== 1 || game.series === undefined || !codes.has(game.blue.team)) continue;
    const series = await ctx.db.get(game.series);
    if (series !== null) found.push(series);
  }
  return found;
}

/** An entry's week as it stood at the deadline: its squad from its latest picks up to the gameweek,
 *  its Captains in the order stored, and its buff. Null before its first gameweek: no squad yet.
 *  Hits are 0: only Save team writes picks so far, and no transfer is stored. */
async function entryWeek(ctx: QueryCtx, entry: Doc<"entries">, gameweek: number, buffs: Doc<"seasons">["settings"]["buffs"]): Promise<ManagerWeek | null> {
  const rows = await ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry._id).lte("gameweek", gameweek))
    .collect();
  if (rows.length === 0) return null;
  const latest = Math.max(...rows.map((row) => row.gameweek));
  const picks = rows.filter((row) => row.gameweek === latest);
  const squad: Squad = {
    starters: picks.flatMap(({ slot, ...row }) => (slot === "bench" ? [] : [{ slot, pick: pickOfPrice(row) }])),
    bench: picks.filter((row) => row.slot === "bench").sort((a, b) => a.benchOrder! - b.benchOrder!).map(pickOfPrice),
  };
  const [captain, secondCaptain] = picks.filter((row) => row.captain).map((row) => pickOfPrice(row).id);
  if (captain === undefined) throw new Error(`Entry ${entry._id} has no Captain in gameweek ${gameweek}.`);
  const play = await ctx.db
    .query("buffPlays")
    .withIndex("by_entry", (q) => q.eq("entry", entry._id).eq("gameweek", gameweek))
    .unique();
  let buff: PlayedBuff | null = null;
  if (play !== null) {
    const held = buffs.find((one) => one.name === play.buff);
    if (held === undefined) throw new Error(`Entry ${entry._id} played ${play.buff}, a buff its season doesn't hold.`);
    buff = { effect: held.effect, multiplier: held.multiplier };
  }
  const armband = secondCaptain === undefined ? { captain } : { captain, secondCaptain };
  return { manager: entry.teamName, gameweek, squad, armband, buff, hits: 0 };
}

/** A season's gameweek as stored: its scoring rules, its series and each pick's games in each, and
 *  every entry's week whose team scores in it. */
async function storedGameweek(ctx: QueryCtx, seasonId: Id<"seasons">, gameweek: number) {
  const season = await ctx.db.get(seasonId);
  const competition = season === null ? null : await ctx.db.get(season.competition);
  if (season === null || competition === null) throw new Error(`No season ${seasonId}.`);
  const rules = scoringRulesOf(season.settings);
  const codes = await teamCodesOf(ctx, competition.name);
  const row = await gameweekOf(ctx, seasonId, gameweek);
  const series = await Promise.all(
    (await seriesInGameweek(ctx, row, codes)).map(async (one) => ({ id: one._id, picks: await storedSeriesGames(ctx, one, codes) })),
  );
  const games = new Map<string, PickSeries[]>();
  for (const one of series) for (const [key, played] of one.picks) games.set(key, [...(games.get(key) ?? []), played]);
  const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", seasonId)).collect();
  const weeks = new Map<Id<"entries">, { entry: Doc<"entries">; week: ManagerWeek }>();
  for (const entry of entries) {
    if (entry.firstGameweek > gameweek) continue;
    const week = await entryWeek(ctx, entry, gameweek, season.settings.buffs);
    if (week !== null) weeks.set(entry._id, { entry, week });
  }
  return { rules, series, games, weeks, state: row.state };
}

/** Each pick's points in each series of a gameweek, by `pickKey`, scored by the season's stored table:
 *  what price form reads (spec/02, Price moves). A pick with none played no series. */
export async function gameweekSeriesPoints(ctx: QueryCtx, season: Doc<"seasons">, codes: ReadonlyMap<Id<"teams">, string>, gameweek: number): Promise<Map<string, number[]>> {
  const rules = scoringRulesOf(season.settings);
  const points = new Map<string, number[]>();
  for (const one of await seriesInGameweek(ctx, await gameweekOf(ctx, season._id, gameweek), codes)) {
    for (const [key, played] of await storedSeriesGames(ctx, one, codes)) points.set(key, [...(points.get(key) ?? []), pickSeriesPoints(played, rules).points]);
  }
  return points;
}

/** A squad's games from the gameweek's, only its own picks'. */
const squadGames = (squad: Squad, games: WeekGames): WeekGames =>
  new Map([...pickKeysOf(squad)].flatMap((key) => (games.has(key) ? [[key, games.get(key)!] as const] : [])));

/** A finished series' line: `entry`'s points from it beside the average manager's. `you` is null with
 *  no entry, or one whose team doesn't score in the series' gameweek yet. */
export const seriesLineOf = internalQuery({
  args: { season: v.id("seasons"), series: v.id("series"), entry: v.optional(v.id("entries")) },
  handler: async (ctx, { season, series: seriesId, entry }): Promise<SeriesLine> => {
    const series = await ctx.db.get(seriesId);
    if (series === null) throw new Error(`No series ${seriesId}.`);
    const gameweek = await gameweekOfSeries(ctx, season, series);
    const stored = await storedGameweek(ctx, season, gameweek);
    const picks = stored.series.find((one) => one.id === seriesId)?.picks;
    if (picks === undefined) throw new Error(`Series ${seriesId} isn't in gameweek ${gameweek}'s series.`);
    const points = new Map([...picks].map(([key, one]) => [key, pickSeriesPoints(one, stored.rules).points]));
    // Every pick with a series in the gameweek played in it.
    const played = new Set(stored.games.keys());
    const manager = ({ entry: row, week }: { entry: Doc<"entries">; week: ManagerWeek }) => ({
      squad: week.squad,
      firstGameweek: row.firstGameweek,
      benchBoost: week.buff?.effect === "benchBoost",
      played,
    });
    const managers = [...stored.weeks.values()].map(manager);
    const mine = entry === undefined ? undefined : stored.weeks.get(entry);
    return seriesLine(mine === undefined ? null : manager(mine), managers, gameweek, points, stored.state === "final");
  },
});

/** One pick's week on Points: each series' game points and series points, and his week's points. */
export interface PickWeek {
  pick: ReturnType<typeof pricedPickOf>;
  series: { series: Id<"series">; games: number[]; points: number }[];
  points: number;
}

/** Points' week: the Average and the average Captain's over every manager whose team scores, and
 *  `entry`'s total and each pick's breakdown; `mine` is null with no entry or none scoring yet. */
export const weekPointsOf = internalQuery({
  args: { season: v.id("seasons"), gameweek: v.number(), entry: v.optional(v.id("entries")) },
  handler: async (ctx, { season, gameweek, entry }) => {
    const stored = await storedGameweek(ctx, season, gameweek);
    const { weekPoints } = pickWeekPoints(stored.games, stored.rules);
    const scored = [...stored.weeks.values()].map(({ entry: row, week }) => ({
      entry: row._id,
      firstGameweek: row.firstGameweek,
      total: scoreWeek(week, squadGames(week.squad, stored.games), stored.rules).total,
      captain: weekPoints.get(playerKey(week.armband.captain)) ?? 0,
    }));
    const averages = weekAverages(scored, gameweek, stored.rules.captainMultiplier);
    const mine = entry === undefined ? undefined : stored.weeks.get(entry);
    return {
      ...averages,
      mine: mine === undefined ? null : { total: scored.find((one) => one.entry === entry)!.total, picks: pickWeeks(mine.week.squad, stored.series, weekPoints, stored.rules) },
    };
  },
});

function pickWeeks(squad: Squad, series: { id: Id<"series">; picks: Map<string, PickSeries> }[], weekPoints: ReadonlyMap<string, number>, rules: ScoringRules): PickWeek[] {
  return allPicks(squad).map((pick) => {
    const key = pickKey(pick);
    const played = series.flatMap(({ id, picks }) => {
      const one = picks.get(key);
      return one === undefined ? [] : [{ series: id, ...pickSeriesPoints(one, rules) }];
    });
    return { pick: pricedPickOf(pick), series: played, points: weekPoints.get(key) ?? 0 };
  });
}
