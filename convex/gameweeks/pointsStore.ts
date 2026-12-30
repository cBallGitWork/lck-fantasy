// Points from stored games (#503): a finished series' `You · Average` line (spec/12, Series page),
// and Points' breakdown, week Average and average Captain (spec/12, Points), each pick's games in a
// stored series (convex/stats/storedSeries.ts), scored by the season's stored table. The managers are
// read a page at a time, one query a page, so a season of thousands stays inside Convex's
// per-function read limit (Craig, 1 Dec 2026, #401). Final, stored games only: live points are #34's.
import { paginationOptsValidator, type PaginationOptions, type PaginationResult } from "convex/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalAction, internalQuery, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { replayingSeries } from "../feeds/live";
import { resultOnceOver, storedSeriesGames, type StoredPickSeries } from "../stats/storedSeries";
import type { Prices } from "../squads/budget";
import { captainTakes, isLimitless, type PlayedBuff } from "../squads/buffs";
import { allPicks, pickKey, pickKeysOf, playerKey, type Squad } from "../squads/squad";
import { playedBuff, savedWeek, storedWeek, transfersAt } from "../squads/storedWeek";
import { settledGameweekOf, settledGameweeksOf, type SettledGameweek } from "../world/gameweekSettings";
import { pricedPickOf, requireSeasonById } from "../world/season";
import { hasResult, isFinalSeries, type PageResult } from "../world/series";
import { splitHandles } from "../world/splitHandle";
import { teamCodesOf } from "../world/teams";
import { deadlinePassed, endOf, gameweekIn, gameweeksOf } from "./gameweek";
import { listingOf, listingsOfWeek } from "./listedSeries";
import { seriesLine, seriesYou, type SeriesLine, type SeriesPoints } from "./seriesLine";
import { weekAverages, type AveragedWeek } from "./weekAverage";
import { pickSeriesPoints, pickWeekPoints, scoreLineup, scoringRulesOf, type ManagerWeek, type PickSeries, type ScoringRules, type WeekGames } from "./weekPoints";
import { addTo } from "../../shared/addTo";

/** The gameweek a series is played in: the last whose deadline it started after. */
function gameweekOfSeries(season: Id<"seasons">, gameweeks: readonly Doc<"gameweeks">[], series: Doc<"series">): number {
  const { startedAt } = series;
  if (startedAt === undefined) throw new Error(`Series ${series._id} was stored before its start was kept: load its games again.`);
  const before = gameweeks.filter((gameweek) => gameweek.deadline <= startedAt);
  if (before.length === 0) throw new Error(`Series ${series._id} started before season ${season}'s first deadline.`);
  return Math.max(...before.map((gameweek) => gameweek.number));
}

/** The competition's series that start in a gameweek, from its deadline to `next`'s, a forfeit when it was
 *  due to (#661). No game is read, each with its Leaguepedia page. The sim holds its whole season's from the
 *  start, so those its clock hasn't reached are here too. */
export async function weekSeries(ctx: QueryCtx, { deadline }: Doc<"gameweeks">, next: Doc<"gameweeks"> | null, codes: ReadonlyMap<Id<"teams">, string>): Promise<(Doc<"series"> & { startedAt: number })[]> {
  const rows = await ctx.db
    .query("series")
    .withIndex("by_startedAt", (q) => q.gte("startedAt", deadline).lt("startedAt", endOf(next)))
    .collect();
  return rows.filter((row) => codes.has(row.teams[0]!)).map((row) => ({ ...row, startedAt: row.startedAt! }));
}

/** A series played in a gameweek: its row, when it started, the league page's listing of it, and each pick's
 *  games in it, by `pickKey`. */
interface PlayedSeries {
  id: Id<"series">;
  row: Doc<"series">;
  startedAt: number;
  listed: PageResult | null;
  picks: Map<string, StoredPickSeries>;
}

/** Each pick's games in the series a gameweek has played so far, provisional ones too, with the league page's
 *  listing of each, which says whether it is over. One the sim's clock hasn't reached isn't played yet. The
 *  week's games are read once. `gameweeks` is its season's, which say where its week and split end. */
export async function seriesInGameweek(ctx: QueryCtx, gameweek: Doc<"gameweeks">, gameweeks: readonly Doc<"gameweeks">[], codes: ReadonlyMap<Id<"teams">, string>): Promise<PlayedSeries[]> {
  const next = gameweeks.find((one) => one.number === gameweek.number + 1) ?? null;
  const at = await now(ctx);
  if (!deadlinePassed(gameweek.deadline, at)) return [];
  // A game starting at `at` is played, as the sim's press counts it.
  const games = await ctx.db
    .query("games")
    .withIndex("by_startedAt", (q) => q.gte("startedAt", gameweek.deadline).lt("startedAt", Math.min(endOf(next), at + 1)))
    .collect();
  const played = (await weekSeries(ctx, gameweek, next, codes)).filter((row) => row.startedAt <= at);
  const priced = await splitHandles(ctx, gameweek.season, gameweeks, gameweek.split);
  const listed = await listingsOfWeek(ctx, gameweek, next);
  return Promise.all(
    played.map(async (row) => ({
      id: row._id,
      row,
      startedAt: row.startedAt,
      listed: listingOf(listed, { ...row, teams: row.teams.map((team) => codes.get(team)) }),
      picks: await storedSeriesGames(ctx, row, codes, priced, games.filter((game) => game.series === row._id)),
    })),
  );
}

/** An entry whose team scores in a gameweek, its week, and the regular transfers it made for it. */
export interface ScoringEntry {
  entry: Doc<"entries">;
  week: ManagerWeek;
  /** The squad he owns, for ownership and his team's value: the week's own, but the saved one under Limitless (spec/06). */
  owned: Squad;
  /** What was paid for each of `owned`, his value with no price left (#1191). */
  ownedPaid: Prices;
  regularTransfers: number;
}

/** An entry's week as it stood at the deadline: its squad and Captains (convex/squads/storedWeek.ts),
 *  its buff (under the gameweek's settings), its hits and its regular transfers, from its season,
 *  gameweeks and competition's zone already read. Null with no team: before its first gameweek, or none saved
 *  in the split yet, a week that scores zero (spec/03, Between the splits). */
export async function entryWeek(
  ctx: QueryCtx,
  gameweeks: readonly SettledGameweek[],
  entry: Doc<"entries">,
  gameweek: number,
  buffs: Doc<"seasons">["settings"]["buffs"],
  zone: string,
): Promise<ScoringEntry | null> {
  const stored = await storedWeek(ctx, entry._id, gameweeks, gameweek);
  if (stored === null) return null;
  const held = await playedBuff(ctx, entry._id, gameweek, buffs);
  const buff: PlayedBuff | null = held === null ? null : { effect: held.effect, multiplier: held.multiplier };
  const { hits, regular } = await transfersAt(ctx, gameweeks, entry, gameweek, zone);
  const week = { manager: entry.teamName, gameweek, squad: stored.squad, armband: stored.armband, buff, hits };
  const owned = isLimitless(held) ? (await savedWeek(ctx, entry._id, gameweeks, gameweek))! : stored;
  return { entry, week, owned: owned.squad, ownedPaid: owned.buyPrices, regularTransfers: regular };
}

/** Managers read in one query. Each one's week reads his picks, his buff and his transfers, a few
 *  dozen documents, so a page stays far inside Convex's per-function read limit. */
export const ENTRIES_PER_PAGE = 100;

/** A season's gameweek as stored: its season with every gameweek and its competition, the scoring rules it ran under (spec/10), its series and each pick's
 *  games in each, `games` holding the final ones' alone, as only they count (spec/11), the entries on `page`, and the week of each whose team scores in it.
 *  The season and its gameweeks are read once a page, not once an entry; `held` is its gameweeks where
 *  the caller has read them. */
export async function storedGameweek(ctx: QueryCtx, seasonId: Id<"seasons">, gameweek: number, page: PaginationOptions, held?: readonly SettledGameweek[]) {
  const { season, competition, gameweeks, codes, rules, settings, series, games, row } = await storedWeekSeries(ctx, seasonId, gameweek, held);
  const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", seasonId)).paginate(page);
  const weeks = new Map<Id<"entries">, ScoringEntry>();
  for (const entry of entries.page) {
    if (entry.firstGameweek > gameweek) continue;
    const scoring = await entryWeek(ctx, gameweeks, entry, gameweek, settings.buffs, competition.timeZone);
    if (scoring !== null) weeks.set(entry._id, scoring);
  }
  return { season, gameweeks, competition, codes, rules, series, games, weeks, entries: entries.page, state: row.state, continueCursor: entries.continueCursor, isDone: entries.isDone };
}

/** `storedGameweek`'s season and series alone, with no entry read. */
export async function storedWeekSeries(ctx: QueryCtx, seasonId: Id<"seasons">, gameweek: number, held?: readonly SettledGameweek[]) {
  const { season, competition } = await requireSeasonById(ctx, seasonId, `Gameweek ${gameweek}`);
  const codes = await teamCodesOf(ctx, competition.name);
  const gameweeks = held ?? (await settledGameweeksOf(ctx, season));
  const row = gameweekIn(gameweeks, seasonId, gameweek);
  const { settings } = row.runsUnder;
  const rules = scoringRulesOf(settings);
  const at = await now(ctx);
  const played = await seriesInGameweek(ctx, row, gameweeks, codes);
  const replaying = await replayingSeries(ctx);
  const series = played.map((one) => ({ ...one, isFinal: !replaying.has(one.id) && isFinalSeries({ ...one.row, listed: one.listed }, season.settings.settled, at) }));
  const games = new Map<string, PickSeries[]>();
  for (const one of series) if (one.isFinal) for (const [key, picked] of one.picks) addTo(games, key, picked);
  return { season, competition, gameweeks, codes, row, settings, rules, series, games };
}

/** Every page of a paged read, from the first, `ENTRIES_PER_PAGE` a page; `read` is one function run each. */
export async function everyPage<R extends Pick<PaginationResult<unknown>, "continueCursor" | "isDone">>(read: (paginationOpts: PaginationOptions) => Promise<R>): Promise<R[]> {
  const pages: R[] = [];
  let cursor: string | null = null;
  for (;;) {
    const page: R = await read({ cursor, numItems: ENTRIES_PER_PAGE });
    pages.push(page);
    if (page.isDone) return pages;
    cursor = page.continueCursor;
  }
}

/** Each pick's points in each series of a gameweek, by `pickKey`, scored by the table it ran under
 *  (spec/10): what price form reads (spec/02, Price moves), a coach's win or loss once it `hasResult`. A pick with none played no series. */
export async function gameweekSeriesPoints(ctx: QueryCtx, season: Doc<"seasons">, codes: ReadonlyMap<Id<"teams">, string>, gameweek: number): Promise<Map<string, number[]>> {
  const row = await settledGameweekOf(ctx, season, gameweek);
  const rules = scoringRulesOf(row.runsUnder.settings);
  const points = new Map<string, number[]>();
  for (const { row: stored, listed, picks } of await seriesInGameweek(ctx, row, await gameweeksOf(ctx, season._id), codes)) {
    for (const [key, played] of picks) addTo(points, key, pickSeriesPoints(resultOnceOver(played, hasResult({ ...stored, listed }, row.state === "final")), rules).points);
  }
  return points;
}

/** A squad's games from the gameweek's, only its own picks'. */
export const squadGames = (squad: Squad, games: WeekGames): WeekGames =>
  new Map([...pickKeysOf(squad)].flatMap((key) => (games.has(key) ? [[key, games.get(key)!] as const] : [])));

/** One page of a series' line: each scoring manager's points from the series on the page, and
 *  `entry`'s when he is on it. */
interface SeriesLinePage {
  gameweek: number;
  managers: SeriesPoints[];
  you: number | null;
  continueCursor: string;
  isDone: boolean;
}

export const seriesLinePage = internalQuery({
  args: { season: v.id("seasons"), series: v.id("series"), entry: v.optional(v.id("entries")), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, series: seriesId, entry, paginationOpts }): Promise<SeriesLinePage> => {
    const series = await ctx.db.get(seriesId);
    if (series === null) throw new Error(`No series ${seriesId}.`);
    const gameweeks = await settledGameweeksOf(ctx, (await requireSeasonById(ctx, season, `Series ${seriesId}`)).season);
    const gameweek = gameweekOfSeries(season, gameweeks, series);
    const stored = await storedGameweek(ctx, season, gameweek, paginationOpts, gameweeks);
    const picks = stored.series.find((one) => one.id === seriesId)?.picks;
    if (picks === undefined) throw new Error(`Series ${seriesId} isn't in gameweek ${gameweek}'s series.`);
    const points = new Map([...picks].map(([key, one]) => [key, pickSeriesPoints(one, stored.rules).points]));
    // Read only once the week is final, so every series in it counts.
    const played = new Set(stored.games.keys());
    const pointsOf = ({ entry: row, week }: { entry: Doc<"entries">; week: ManagerWeek }): SeriesPoints => ({
      firstGameweek: row.firstGameweek,
      points: seriesYou({ squad: week.squad, benchBoost: week.buff?.effect === "benchBoost", played }, points, stored.state === "final"),
    });
    const mine = entry === undefined ? undefined : stored.weeks.get(entry);
    return {
      gameweek,
      managers: [...stored.weeks.values()].map(pointsOf),
      you: mine === undefined ? null : pointsOf(mine).points,
      continueCursor: stored.continueCursor,
      isDone: stored.isDone,
    };
  },
});

/** A finished series' line: `entry`'s points from it beside the average manager's. `you` is null with
 *  no entry, or one whose team doesn't score in the series' gameweek yet. */
export const seriesLineOf = internalAction({
  args: { season: v.id("seasons"), series: v.id("series"), entry: v.optional(v.id("entries")) },
  handler: async (ctx, args): Promise<SeriesLine> => {
    const pages = await everyPage((paginationOpts): Promise<SeriesLinePage> => ctx.runQuery(internal.gameweeks.pointsStore.seriesLinePage, { ...args, paginationOpts }));
    const you = pages.find((page) => page.you !== null)?.you ?? null;
    return seriesLine(you, pages.flatMap((page) => page.managers), pages[0]!.gameweek);
  },
});

/** One pick's week on Points: each series' game points and series points, and his week's points. */
interface PickWeek {
  pick: ReturnType<typeof pricedPickOf>;
  series: { series: Id<"series">; games: number[]; points: number }[];
  points: number;
}

/** `entry`'s week on Points: his total and each pick's breakdown. */
interface MyWeek {
  total: number;
  picks: PickWeek[];
}

/** One page of Points' week: each scoring manager's week on the page as the averages read it, and
 *  `entry`'s when he is on it. */
interface WeekPointsPage {
  managers: AveragedWeek[];
  mine: MyWeek | null;
  /** A series of the week is final. */
  played: boolean;
  continueCursor: string;
  isDone: boolean;
}

export const weekPointsPage = internalQuery({
  args: { season: v.id("seasons"), gameweek: v.number(), entry: v.optional(v.id("entries")), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, gameweek, entry, paginationOpts }): Promise<WeekPointsPage> => {
    const stored = await storedGameweek(ctx, season, gameweek, paginationOpts);
    const points = pickWeekPoints(stored.games, stored.rules);
    const scored = [...stored.weeks.values()].map(({ entry: row, week }) => ({
      entry: row._id,
      firstGameweek: row.firstGameweek,
      total: scoreLineup(week, points, stored.rules, stored.state === "final").total,
      captain: points.weekPoints.get(playerKey(week.armband.captain)) ?? 0,
      captainMultiplier: captainTakes(week.buff, stored.rules.captainMultiplier),
    }));
    const mine = entry === undefined ? undefined : stored.weeks.get(entry);
    return {
      managers: scored.map(({ firstGameweek, total, captain, captainMultiplier }) => ({ firstGameweek, total, captain, captainMultiplier })),
      mine: mine === undefined ? null : { total: scored.find((one) => one.entry === entry)!.total, picks: pickWeeks(mine.week.squad, stored.series.filter((one) => one.isFinal), points.weekPoints, stored.rules) },
      played: stored.games.size > 0,
      continueCursor: stored.continueCursor,
      isDone: stored.isDone,
    };
  },
});

/** Points' week: the Average and the average Captain's over every manager whose team scores, both
 *  null before anyone has scored, and `entry`'s total and each pick's breakdown; `mine` is null with no entry or none scoring yet. */
export const weekPointsOf = internalAction({
  args: { season: v.id("seasons"), gameweek: v.number(), entry: v.optional(v.id("entries")) },
  handler: async (ctx, args): Promise<{ average: number | null; captain: number | null; mine: MyWeek | null }> => {
    const pages = await everyPage((paginationOpts): Promise<WeekPointsPage> => ctx.runQuery(internal.gameweeks.pointsStore.weekPointsPage, { ...args, paginationOpts }));
    const averages = weekAverages(pages.flatMap((page) => page.managers), args.gameweek, pages[0]!.played);
    return { ...averages, mine: pages.find((page) => page.mine !== null)?.mine ?? null };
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
