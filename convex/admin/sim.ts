// The admin's Sim page (#398): the sim's date, and its Next day and Play to end, each saying what it
// played: the series and any deadline passed. Next day replays the day's games through the live
// path (convex/feeds/replay.ts); Play to end skips the replay (Craig, 19 Nov 2026) and plays a deadline
// at a time, so test managers make every week on the way (#768). Both wait until the last press is done
// and the day's replays are final (spec/15, The clock). Start begins a loaded run and Wipe clears one
// (spec/15, Playing along).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { replayDay } from "../feeds/replay";
import { bookNext, gameweeksPlayed } from "../gameweeks/entryGameweeks";
import { moveRun } from "../squads/priceMoveStore";
import { requireAdmin } from "./access";
import { gamesBetween, isSim, markPlaying, nextGame, playNextDay, playToNextStop, pressPlaying, requireSim, restOfSeason, runStart, seasonsOf, setSimClock, simClock, type ClockMove } from "./clock";
import { gameweeksOf } from "../gameweeks/gameweek";
import { findSeason, requireSeason } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { simManagers, testManagersIn } from "./testManagerStore";
import { MS_PER_DAY } from "../../shared/time";

/** The Sim page: not the sim, a sim whose clock isn't started, or its moment, whether a game is left,
 *  whether a passed deadline's price move is still to be stored (one that failed, once no press is playing),
 *  whether the last press is still playing, how many games are still replaying and, while a loaded run
 *  waits for Start, how many test managers its plan signs up. */
export type SimState = { sim: false } | { sim: true; now: null } | { sim: true; now: number; gamesLeft: boolean; moveLeft: boolean; playing: boolean; replaying: number; start: number | null };

/** What a press plays: the clock's new moment (null when no game was left; for Play to end, the season's
 *  end, reached a deadline at a time), the series it plays and the gameweeks whose deadlines it passes;
 *  or that it was ignored, as another press had already moved the clock from the moment it was pressed at. */
export type Played = { to: number | null; series: number; deadlines: number[] } | { ignored: true };

export const simState = query({
  args: {},
  handler: async (ctx): Promise<SimState> => {
    await requireAdmin(ctx);
    if (!isSim()) return { sim: false };
    const clock = await simClock(ctx);
    if (clock === null) return { sim: true, now: null };
    const competitions = await ctx.db.query("competitions").collect();
    const moves = await Promise.all(competitions.map(({ name }) => anyMoveDue(ctx, name, clock.now)));
    return { sim: true, now: clock.now, gamesLeft: (await nextGame(ctx, clock.now)) !== null, moveLeft: moves.includes(true), playing: pressPlaying(clock), replaying: (await replaying(ctx)).length, start: (await startOf(ctx)) === null ? null : simManagers() };
  },
});

/** Where a run waiting for Start begins: null until the load's last steps set the clock, and once the
 *  clock has moved on or test managers have signed up. */
async function startOf(ctx: QueryCtx): Promise<number | null> {
  const clock = await simClock(ctx);
  const found = await findSeason(ctx, SIM_PLAN.league, SIM_PLAN.year);
  if (clock === null || found === null) return null;
  const gameweeks = await gameweeksOf(ctx, found.season._id);
  // A wipe that stopped part-way leaves a season with none.
  if (gameweeks.length === 0) return null;
  const at = runStart(gameweeks.map((gameweek) => gameweek.deadline));
  return clock.now > at || (await testManagersIn(ctx, found.season._id)) ? null : at;
}

/** Begins a loaded run: the clock at its season's start and `managers` test managers signed up. */
export const start = mutation({
  args: { managers: v.number() },
  handler: async (ctx, { managers }): Promise<null> => {
    await requireAdmin(ctx);
    requireSim();
    await refuseWhilePlaying(ctx);
    const most = simManagers();
    if (!Number.isInteger(managers) || managers < 1 || managers > most) throw new Error(`A run has 1 to ${most} test managers.`);
    const at = await startOf(ctx);
    if (at === null) throw new Error("No run is waiting to start: wipe this one, then load the season again.");
    await setSimClock(ctx, at);
    await markPlaying(ctx, true);
    await ctx.scheduler.runAfter(0, internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers }] });
    return null;
  },
});

/** Clears the run (wipe.ts), replays and all; its season is loaded again before the next Start. */
export const wipe = mutation({
  args: {},
  handler: async (ctx): Promise<null> => {
    await requireAdmin(ctx);
    requireSim();
    await refuseWhilePlaying(ctx);
    const { competition, season } = await requireSeason(ctx, SIM_PLAN.league, SIM_PLAN.year);
    await markPlaying(ctx, true);
    await ctx.scheduler.runAfter(0, internal.admin.wipe.wipeSeason, { competition: competition.name, year: season.year });
    return null;
  },
});

/** Refuses a press while the last one's jobs are still running. */
async function refuseWhilePlaying(ctx: QueryCtx) {
  const clock = await simClock(ctx);
  if (clock !== null && pressPlaying(clock)) throw new Error("Still playing the last press: press again once it's done.");
}

/** `at` is the sim's moment the admin pressed at, as their page showed it. */
const pressArgs = { competition: v.string(), at: v.number() };

/** Both presses: an admin's, on the sim only, once the last press is done and the day's replays are final. A press from a
 *  moment the clock has already left is ignored, so two presses at once play one day (Craig,
 *  9 Dec 2026). Returns whether to play it. */
async function requirePress(ctx: QueryCtx, at: number): Promise<boolean> {
  await requireAdmin(ctx);
  requireSim();
  const clock = await simClock(ctx);
  if (clock !== null && clock.now !== at) return false;
  await refuseWhilePlaying(ctx);
  await refuseWhileReplaying(ctx);
  return true;
}

const IGNORED: Played = { ignored: true };

export const nextDay = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const move = await playNextDay(ctx, competition);
    if (move.to === null) return retryMoves(ctx, competition, move.from);
    const games = await gamesBetween(ctx, move.from, move.to);
    await replayDay(ctx, competition, games);
    await bookPress(ctx, competition, move, false);
    // Each series the day played is counted once, by its game 1.
    return { to: move.to, series: games.filter((game) => game.gameNumber === 1).length, deadlines: await deadlinesPassed(ctx, competition, move) };
  },
});

export const playToEnd = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const rest = await restOfSeason(ctx, competition);
    if (rest.to === null) return retryMoves(ctx, competition, rest.from);
    await bookPress(ctx, competition, await playToNextStop(ctx, competition), true);
    return { to: rest.to, series: await seriesLeft(ctx, rest.from), deadlines: await deadlinesPassed(ctx, competition, rest) };
  },
});

/** A press's last job: Play to end's next step in the competition `playOn`, else the press is done. */
export const finishPress = internalMutation({
  args: { playOn: v.union(v.string(), v.null()) },
  handler: async (ctx, { playOn }): Promise<null> => {
    requireSim();
    const move = playOn === null ? null : await playToNextStop(ctx, playOn);
    if (playOn === null || move === null || move.to === null) await markPlaying(ctx, false);
    else await bookPress(ctx, playOn, move, true);
    return null;
  },
});

/** A press with no game left: a price move that failed at the season's end runs again, with the points and
 *  test managers that waited for it, the clock staying put; with none, nothing is left to play. */
async function retryMoves(ctx: MutationCtx, competition: string, at: number): Promise<Played> {
  if (!(await anyMoveDue(ctx, competition, at))) return { to: null, series: 0, deadlines: [] };
  await bookPress(ctx, competition, { from: at, to: at }, false);
  return { to: at, series: 0, deadlines: [] };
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

/** Books what a move of the clock sets off, one job after another. Prices move at each deadline it passed,
 *  in turn (spec/02, Price moves), then each gameweek it played games in has its entries' points stored
 *  again (#622) and checked against the backtest's scorer (spec/10, The road to launch, step 1; #401),
 *  and test managers make the week now open (#400). Points wait for the last move, as a split's first
 *  deadline keeps and fixes teams (spec/03, Between the splits). A move an earlier press failed at runs
 *  again first, so no press scores a week before its prices are in (#768). With `playOn`, Play to end's
 *  next step follows. */
async function bookPress(ctx: MutationCtx, name: string, { from, to }: ClockMove, playOn: boolean): Promise<void> {
  const seasons = await Promise.all(
    (await seasonsOf(ctx, name)).map(async ({ season, gameweeks }) => {
      const due = await movesDue(ctx, season._id, gameweeks, to!);
      const since = Math.min(from, ...due.map((gameweek) => gameweek.deadline - 1));
      return { season: season._id, moves: due.map((gameweek) => gameweek.number), points: gameweeksPlayed(gameweeks, since, to!) };
    }),
  );
  await markPlaying(ctx, true);
  // The press is done when the season being played is: the one whose deadline passed or whose games were played.
  const main = seasons.find((one) => one.moves.length > 0) ?? seasons.find((one) => one.points.length > 0) ?? seasons[0];
  for (const one of seasons) {
    const then = { points: one.points, testManagers: true, ...(one === main && { finish: { playOn: playOn ? name : null } }) };
    if (one.moves.length > 0) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.movePrices, { season: one.season, gameweeks: one.moves, then });
    else await bookNext(ctx, one.season, then);
  }
}

/** The gameweeks whose deadlines have passed by `to` with no price move stored, in order. */
async function movesDue(ctx: QueryCtx, season: Id<"seasons">, gameweeks: readonly Doc<"gameweeks">[], to: number) {
  const passed = gameweeks.filter((gameweek) => gameweek.deadline <= to);
  const runs = await Promise.all(passed.map((gameweek) => moveRun(ctx, season, gameweek.number)));
  return passed.filter((_, i) => runs[i] === null);
}

/** Whether any of the competition's passed deadlines has no price move stored. */
async function anyMoveDue(ctx: QueryCtx, name: string, at: number): Promise<boolean> {
  const due = await Promise.all((await seasonsOf(ctx, name)).map(({ season, gameweeks }) => movesDue(ctx, season._id, gameweeks, at)));
  return due.some((gameweeks) => gameweeks.length > 0);
}

/** The competition's gameweeks whose deadlines fall in the move, in order. */
async function deadlinesPassed(ctx: QueryCtx, name: string, { from, to }: ClockMove): Promise<number[]> {
  const gameweeks = (await seasonsOf(ctx, name)).flatMap((one) => one.gameweeks);
  return gameweeks.filter((gw) => gw.deadline > from && gw.deadline <= to!).map((gw) => gw.number).sort((a, b) => a - b);
}
