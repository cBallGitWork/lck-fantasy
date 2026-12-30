// The admin's Sim page (#398): the sim's date, and its Next day, End of week and Play to end, each saying
// what it played: the series and any deadline passed. Next day replays the day's games through the live
// path (convex/feeds/replay.ts); the other two skip the replay (Craig, 19 Nov 2026), and Play to end plays a
// deadline at a time, so test managers make every week on the way (#768). All wait until the last press is done
// and the day's replays are final (spec/15, The clock). Start begins a loaded run and Wipe clears one
// (spec/15, Playing along).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { beingRead } from "../feeds/live";
import { replayDay } from "../feeds/replay";
import { bookNext } from "../gameweeks/entryGameweeks";
import { hasStep, isOpen } from "../gameweeks/finishWeek";
import { moveRun } from "../squads/priceMoveStore";
import { requireAdmin } from "./access";
import { gamesBetween, isSim, markPlaying, nextGame, playNextDay, playToNextStop, playToWeekEnd, pressPlaying, requireSim, restOfSeason, runStart, seasonsOf, setSimClock, simClock, type ClockMove } from "./clock";
import { gameweeksOf, stagesToLoad } from "../gameweeks/gameweek";
import { findSeason, requireSeason } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { simManagers, testManagersIn } from "./testManagerStore";
import { throwTroubles } from "./simTrouble";
import { MS_PER_DAY } from "../../shared/time";

/** The Sim page: not the sim, a sim whose clock isn't started, or its moment, whether a game is left,
 *  whether a gameweek past its deadline isn't final (at the season's end, one whose price move or points failed),
 *  whether the last press is still playing, how many games are still replaying and, while a loaded run
 *  waits for Start, how many test managers its plan signs up. */
export type SimState = { sim: false } | { sim: true; now: null } | { sim: true; now: number; gamesLeft: boolean; weekLeft: boolean; playing: boolean; replaying: number; start: number | null };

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
    const weeks = await Promise.all(competitions.map(({ name }) => anyWeekOpen(ctx, name, clock.now)));
    return { sim: true, now: clock.now, gamesLeft: (await nextGame(ctx, clock.now)) !== null, weekLeft: weeks.includes(true), playing: pressPlaying(clock), replaying: (await beingRead(ctx)).length, start: (await startOf(ctx)) === null ? null : simManagers() };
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

/** Every press: an admin's, on the sim only, once the last press is done and the day's replays are final. A press from a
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
    if (move.to === null) return retryWeek(ctx, competition, move.from);
    // Before the day's games are read, so a series moved off the day isn't played on it.
    await throwTroubles(ctx, move.to);
    const games = await gamesBetween(ctx, move.from, move.to);
    await replayDay(ctx, competition, games);
    await bookPress(ctx, competition, move.to, false);
    // Each series the day played is counted once, by its game 1; a remade game 1 is in none.
    return { to: move.to, series: games.filter((game) => game.gameNumber === 1 && game.series !== undefined).length, deadlines: await deadlinesPassed(ctx, competition, move) };
  },
});

/** End of week: every series left in the gameweek is final at once, with the week's points and auto-subs. */
export const weekEnd = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const move = await playToWeekEnd(ctx, competition);
    if (move.to === null) return retryWeek(ctx, competition, move.from);
    await bookPress(ctx, competition, move.to, false);
    return { to: move.to, series: await seriesLeft(ctx, move.from, move.to), deadlines: await deadlinesPassed(ctx, competition, move) };
  },
});

export const playToEnd = mutation({
  args: pressArgs,
  handler: async (ctx, { competition, at }): Promise<Played> => {
    if (!(await requirePress(ctx, at))) return IGNORED;
    const rest = await restOfSeason(ctx, competition);
    if (rest.to === null) return retryWeek(ctx, competition, rest.from);
    await bookPress(ctx, competition, (await playToNextStop(ctx, competition)).to!, true);
    return { to: rest.to, series: await seriesLeft(ctx, rest.from), deadlines: await deadlinesPassed(ctx, competition, rest) };
  },
});

/** A press's last job: trouble that waited for its price moves thrown (simTrouble.ts), then Play to end's next
 *  step in the competition `playOn`, else the press is done. */
export const finishPress = internalMutation({
  args: { playOn: v.union(v.string(), v.null()) },
  handler: async (ctx, { playOn }): Promise<null> => {
    requireSim();
    await throwTroubles(ctx, (await simClock(ctx))!.now);
    const move = playOn === null ? null : await playToNextStop(ctx, playOn);
    if (playOn === null || move === null || move.to === null) await markPlaying(ctx, false);
    else await bookPress(ctx, playOn, move.to, true);
    return null;
  },
});

/** A press with no game left: a price move or points that failed at the season's end run again, with the
 *  test managers that waited for them, the clock staying put; with none, nothing is left to play. */
async function retryWeek(ctx: MutationCtx, competition: string, at: number): Promise<Played> {
  if (!(await anyWeekOpen(ctx, competition, at))) return { to: null, series: 0, deadlines: [] };
  await bookPress(ctx, competition, at, false);
  return { to: at, series: 0, deadlines: [] };
}

/** The series whose game 1 starts after `from`, up to `to`, counted from the series rows: the season's games, each
 *  with its Leaguepedia page, are more than one mutation may read. A series ending more than a day
 *  after `from` started after it, and one ending by `to` started before it; one near either end may
 *  not have, so its game 1 is read. A forfeit has no game to play. */
async function seriesLeft(ctx: QueryCtx, from: number, to = Infinity): Promise<number> {
  let count = 0;
  for (const { firstGame, endedAt } of await ctx.db.query("series").collect()) {
    if (firstGame === undefined || endedAt <= from || endedAt > to + MS_PER_DAY) continue;
    if (endedAt > from + MS_PER_DAY && endedAt <= to) count++;
    else {
      const { startedAt } = (await ctx.db.get(firstGame))!;
      if (startedAt > from && startedAt <= to) count++;
    }
  }
  return count;
}

/** Every press waits until the day's replays are final (spec/15, The clock). */
async function refuseWhileReplaying(ctx: QueryCtx) {
  const games = (await beingRead(ctx)).length;
  if (games > 0) throw new Error(`Still replaying ${games} of the day's games: press again once they're final.`);
}

/** Books what the clock moving to `to` sets off, one job after another, once the feed trouble it reached is
 *  thrown (simTrouble.ts). Prices move at each deadline it passed,
 *  in turn (spec/02, Price moves), then, once the day's replays have played, each gameweek past its deadline and not final has its entries' points
 *  stored (and one final with its tables still to keep, them kept), turns final after its last series (convex/gameweeks/finishWeek.ts, #758), and is checked against the backtest's scorer (spec/10, The road to launch, step 1; #401),
 *  and test managers make the week now open (#400). Points wait for the last move, as a split's first
 *  deadline keeps and fixes teams (spec/03, Between the splits). A move an earlier press failed at runs
 *  again first, so no press scores a week before its prices are in (#768). With `playOn`, Play to end's
 *  next step follows. */
async function bookPress(ctx: MutationCtx, name: string, to: number, playOn: boolean): Promise<void> {
  await throwTroubles(ctx, to);
  const seasons = await Promise.all(
    (await seasonsOf(ctx, name)).map(async ({ season, gameweeks }) => {
      const moves = await movesDue(ctx, season, gameweeks, to);
      return { season: season._id, moves, points: gameweeks.filter((gameweek) => hasStep(gameweek, to)).map((gameweek) => gameweek.number) };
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

/** The gameweeks whose deadlines have passed by `to` with no price move stored, in order; not a split's last
 *  stored week with a stage still to load, which moves once the next week is stored (#1198). */
async function movesDue(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], to: number): Promise<number[]> {
  const passed = gameweeks.filter((gameweek) => gameweek.deadline <= to && stagesToLoad(season, gameweeks, gameweek).length === 0);
  const runs = await Promise.all(passed.map((gameweek) => moveRun(ctx, season._id, gameweek.number)));
  return passed.filter((_, i) => runs[i] === null).map((gameweek) => gameweek.number);
}

/** Whether any of the competition's gameweeks past its deadline isn't final. */
const anyWeekOpen = async (ctx: QueryCtx, name: string, at: number): Promise<boolean> =>
  (await seasonsOf(ctx, name)).some(({ gameweeks }) => gameweeks.some((gameweek) => isOpen(gameweek, at)));

/** The competition's gameweeks whose deadlines fall in the move, in order. */
async function deadlinesPassed(ctx: QueryCtx, name: string, { from, to }: ClockMove): Promise<number[]> {
  const gameweeks = (await seasonsOf(ctx, name)).flatMap((one) => one.gameweeks);
  return gameweeks.filter((gw) => gw.deadline > from && gw.deadline <= to!).map((gw) => gw.number).sort((a, b) => a - b);
}
