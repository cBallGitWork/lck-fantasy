// The admin's Sim page (#398): the sim's date, and its Next day and Play to end, each saying what it
// played: the series and any deadline passed. Next day replays the day's games through the live
// path (convex/feeds/replay.ts); Play to end skips the replay (Craig, 19 Nov 2026). Both wait until
// the day's replays are final (spec/15, The clock).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { replayDay } from "../feeds/replay";
import { gameweeksPlayed } from "../gameweeks/entryGameweeks";
import { gameweeksOf } from "../gameweeks/gameweek";
import { competitionByName } from "../world/season";
import { requireAdmin } from "./access";
import { isSim, nextGame, playNextDay, playRest, requireSim, simClock, type ClockMove } from "./clock";
import { MS_PER_DAY } from "../../shared/time";

/** The Sim page: not the sim, a sim whose clock isn't started, or its moment, whether a game is left
 *  and how many games are still replaying. */
export type SimState = { sim: false } | { sim: true; now: null } | { sim: true; now: number; gamesLeft: boolean; replaying: number };

/** What a press played: the clock's new moment (null when no game was left), the series it played and
 *  the gameweeks whose deadlines it passed; or that it was ignored, as another press had already
 *  moved the clock from the moment it was pressed at. */
export type Played = { to: number | null; series: number; deadlines: number[] } | { ignored: true };

export const simState = query({
  args: {},
  handler: async (ctx): Promise<SimState> => {
    await requireAdmin(ctx);
    if (!isSim()) return { sim: false };
    const clock = await simClock(ctx);
    if (clock === null) return { sim: true, now: null };
    return { sim: true, now: clock.now, gamesLeft: (await nextGame(ctx, clock.now)) !== null, replaying: (await replaying(ctx)).length };
  },
});

/** `at` is the sim's moment the admin pressed at, as their page showed it. */
const pressArgs = { competition: v.string(), at: v.number() };

/** Both presses: an admin's, on the sim only, once the day's replays are final. A press from a
 *  moment the clock has already left is ignored, so two presses at once play one day (Craig,
 *  9 Dec 2026). Returns whether to play it. */
async function requirePress(ctx: QueryCtx, at: number): Promise<boolean> {
  await requireAdmin(ctx);
  requireSim();
  const clock = await simClock(ctx);
  if (clock !== null && clock.now !== at) return false;
  await refuseWhileReplaying(ctx);
  return true;
}

const IGNORED: Played = { ignored: true };

export const nextDay = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const move = await playNextDay(ctx, competition);
    if (move.to !== null) await replayDay(ctx, competition, move.from, move.to);
    return played(ctx, competition, move, await seriesInDay(ctx, move));
  },
});

export const playToEnd = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const move = await playRest(ctx, competition);
    return played(ctx, competition, move, await seriesLeft(ctx, move.from));
  },
});

/** The series a day's move played, each counted once, by its game 1. */
async function seriesInDay(ctx: QueryCtx, { from, to }: ClockMove): Promise<number> {
  if (to === null) return 0;
  const games = await ctx.db
    .query("games")
    .withIndex("by_startedAt", (q) => q.gt("startedAt", from).lte("startedAt", to))
    .collect();
  return games.filter((game) => game.gameNumber === 1).length;
}

/** The series whose game 1 starts after `from`, counted from the series rows: the season's games, each
 *  with its Leaguepedia page, are more than one mutation may read. A series ending more than a day
 *  after `from` started after it; one ending sooner may be under way, so its game 1 is read. A
 *  forfeit has no game to play. */
async function seriesLeft(ctx: QueryCtx, from: number): Promise<number> {
  let count = 0;
  for (const { firstGame, endedAt } of await ctx.db.query("series").collect()) {
    if (firstGame === undefined || endedAt <= from) continue;
    if (endedAt > from + MS_PER_DAY || (await ctx.db.get(firstGame))!.startedAt > from) count++;
  }
  return count;
}

/** The games still being read. On the sim every live game is a replay; one whose feed went down has
 *  raised its alert, so it holds nothing up while it is checked. */
const replaying = (ctx: QueryCtx) => ctx.db.query("liveFrames").withIndex("by_state", (q) => q.eq("state", "polling")).collect();

/** Both presses wait until the day's replays are final (spec/15, The clock). */
async function refuseWhileReplaying(ctx: QueryCtx) {
  const games = (await replaying(ctx)).length;
  if (games > 0) throw new Error(`Still replaying ${games} of the day's games: press again once they're final.`);
}

/** What a move played: its `series`, and the competition's deadlines it passed. Prices move at each of
 *  those deadlines, in turn, straight after (spec/02, Price moves), then test managers make the week
 *  now open (#400), and each gameweek it played games in has its entries' points stored again (#622),
 *  then checked against the backtest's scorer (spec/10, The road to launch, step 1; #401). */
async function played(ctx: MutationCtx, name: string, { from, to }: ClockMove, series: number): Promise<Played> {
  if (to === null) return { to, series: 0, deadlines: [] };
  const passed = await deadlinesPassed(ctx, name, from, to);
  for (const { season, gameweeks, scored } of passed) {
    // Test managers make the week now open once its prices have moved; a press that passed no
    // deadline lets them make it once its transfers open, as between the splits.
    if (gameweeks.length > 0) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.movePrices, { season, gameweeks, thenTestManagers: true });
    else await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season });
    for (const gameweek of scored) await ctx.scheduler.runAfter(0, internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: null, thenCheck: true });
  }
  return { to, series, deadlines: passed.flatMap((one) => one.gameweeks).sort((a, b) => a - b) };
}

/** Each of the competition's seasons, the gameweeks whose deadlines fall in the move, in order, and
 *  the gameweeks it played games in. */
async function deadlinesPassed(ctx: QueryCtx, name: string, from: number, to: number): Promise<{ season: Id<"seasons">; gameweeks: number[]; scored: number[] }[]> {
  const competition = await competitionByName(ctx, name);
  if (competition === null) return [];
  const seasons = await ctx.db.query("seasons").withIndex("by_competition", (q) => q.eq("competition", competition._id)).collect();
  return Promise.all(
    seasons.map(async (season) => {
      const gameweeks = await gameweeksOf(ctx, season._id);
      return {
        season: season._id,
        gameweeks: gameweeks.filter((gw) => gw.deadline > from && gw.deadline <= to).map((gw) => gw.number),
        scored: gameweeksPlayed(gameweeks, from, to),
      };
    }),
  );
}
