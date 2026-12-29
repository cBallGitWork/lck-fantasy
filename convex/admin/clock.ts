// The one clock every server read and write takes its "now" from (#398; no spec file covers the sim yet):
// real time on the real site, the stored moment on the sim. On the sim an admin's Next day plays one
// match day, passing its deadline when it comes, End of week plays the rest of a week, and Play to end
// runs the rest of the season a deadline at a time.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { refuse } from "../refusal";
import { transferWeek } from "../squads/storedWeek";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { competitionByName } from "../world/season";
import { MS_PER_MINUTE } from "../../shared/time";
import { nextMidnight } from "../../shared/zone";

/** The deployment setting that makes a Convex project the sim: `true` there, unset on the real site. */
export const SIM_SETTING = "FLOL_SIM";

export const isSim = () => process.env[SIM_SETTING] === "true";

/** Now, in ms since the epoch: the real time, or on the sim its stored moment. A sim whose clock was
 *  never started is a broken setup, said so. */
export async function now(ctx: QueryCtx): Promise<number> {
  return isSim() ? (await startedSimClock(ctx)).now : Date.now();
}

/** The moment a run of the sim starts at: just before its season's first deadline, so a team can still be picked for it. */
export const runStart = (deadlines: readonly number[]): number => Math.min(...deadlines) - 1;

/** Sets the sim's clock, such as to the start of its season once it is loaded. */
export const startSimClock = internalMutation({
  args: { at: v.number() },
  handler: async (ctx, { at }) => {
    requireSim();
    await setSimClock(ctx, at);
  },
});

/** The sim's clock at `at`, with no press playing. */
export async function setSimClock(ctx: MutationCtx, at: number): Promise<void> {
  const clock = await simClock(ctx);
  if (clock === null) await ctx.db.insert("simClock", { now: at });
  else await ctx.db.patch(clock._id, { now: at, playing: undefined });
}

/** Where a press moved the clock: from its old moment to its new one, or null when no game was left. */
export type ClockMove = { from: number; to: number | null };

/** One match day played: the clock moves to the end of the next day a game starts on, in the
 *  competition's zone, passing that day's deadline if it has one; unmoved when no game is left. A later
 *  split's window opening first stops it there, so test managers pick a team for the split (#768). */
export async function playNextDay(ctx: MutationCtx, competition: string): Promise<ClockMove> {
  const zone = await zoneOf(ctx, competition);
  const clock = await startedSimClock(ctx);
  const next = await nextGame(ctx, clock.now);
  const to = next === null ? null : Math.min(nextMidnight(next.startedAt, zone), ...(await splitWindows(ctx, competition, clock.now)));
  if (to !== null) await ctx.db.patch(clock._id, { now: to });
  return { from: clock.now, to };
}

/** The gameweek being played, or the next one, played to its end: the clock moves to the end of its last match
 *  day, before the next deadline, so a team can still be changed for the week after (Craig, 23 Dec 2026). A later
 *  split's window opening first stops it there, as Next day; unmoved when no game is left. */
export async function playToWeekEnd(ctx: MutationCtx, competition: string): Promise<ClockMove> {
  const clock = await startedSimClock(ctx);
  const next = await nextGame(ctx, clock.now);
  if (next === null) return { from: clock.now, to: null };
  const zone = await zoneOf(ctx, competition);
  const deadlines = (await seasonsOf(ctx, competition)).flatMap(({ gameweeks }) => gameweeks.map((gameweek) => gameweek.deadline));
  const nextDeadline = Math.min(...deadlines.filter((deadline) => deadline > next.startedAt));
  const last = (await gamesAfter(ctx, clock.now, nextDeadline).order("desc").first())!;
  const to = Math.min(nextMidnight(last.startedAt, zone), nextDeadline - 1, ...(await splitWindows(ctx, competition, clock.now)));
  await ctx.db.patch(clock._id, { now: to });
  return { from: clock.now, to };
}

/** Where Play to end ends: the end of the last day a game starts on, or null when no game is left.
 *  Only the last game is read: a season's games, each with its Leaguepedia page, are more than one
 *  mutation may. */
export async function restOfSeason(ctx: QueryCtx, competition: string): Promise<ClockMove> {
  const zone = await zoneOf(ctx, competition);
  const { now: from } = await startedSimClock(ctx);
  const last = await gamesAfter(ctx, from).order("desc").first();
  return { from, to: last === null ? null : nextMidnight(last.startedAt, zone) };
}

/** One of Play to end's steps (#768): the clock moves to the end of the next deadline's day or a later
 *  split's window opening, whichever is first, so every week is played on the way; past the last of
 *  them, to the season's end. Unmoved when no game is left. */
export async function playToNextStop(ctx: MutationCtx, competition: string): Promise<ClockMove> {
  const { from, to: end } = await restOfSeason(ctx, competition);
  if (end === null) return { from, to: null };
  const zone = await zoneOf(ctx, competition);
  const deadlines = (await seasonsOf(ctx, competition)).flatMap(({ gameweeks }) => gameweeks.map((gameweek) => gameweek.deadline));
  const days = deadlines.filter((deadline) => deadline > from).map((deadline) => nextMidnight(deadline, zone));
  const to = Math.min(end, ...days, ...(await splitWindows(ctx, competition, from)));
  await ctx.db.patch((await startedSimClock(ctx))._id, { now: to });
  return { from, to };
}

/** The competition's seasons, each with its gameweeks and their settings. */
export async function seasonsOf(ctx: QueryCtx, name: string) {
  const competition = await competitionByName(ctx, name);
  if (competition === null) return [];
  const seasons = await ctx.db.query("seasons").withIndex("by_competition", (q) => q.eq("competition", competition._id)).collect();
  return Promise.all(seasons.map(async (season) => ({ season, zone: competition.timeZone, gameweeks: await settledGameweeksOf(ctx, season) })));
}

/** When each later split's transfers open after `from` (spec/03, Between the splits). */
async function splitWindows(ctx: QueryCtx, competition: string, from: number): Promise<number[]> {
  return (await seasonsOf(ctx, competition))
    .flatMap(({ zone, gameweeks }) => gameweeks.map((gameweek) => transferWeek(gameweeks, gameweek, null, zone)))
    .filter((week) => week.opensSplit && week.opensAt > from)
    .map((week) => week.opensAt);
}

/** How long a press's jobs may go without moving on before they are taken as stopped, in real time:
 *  longer than any one of them runs, so a crashed press never locks the sim. */
const STOPPED_AFTER_MS = 15 * MS_PER_MINUTE;

/** Whether a press's jobs are still running: its price moves, points and test managers. */
export const pressPlaying = (clock: Doc<"simClock">): boolean => clock.playing !== undefined && Date.now() - clock.playing < STOPPED_AFTER_MS;

/** Marks a press's jobs as moving on, or, with `false`, as done. Nothing on the real site. */
export async function markPlaying(ctx: MutationCtx, playing: boolean): Promise<void> {
  const clock = isSim() ? await simClock(ctx) : null;
  if (clock !== null) await ctx.db.patch(clock._id, { playing: playing ? Date.now() : undefined });
}

/** The games starting after `from` and before `before`, in order of start. */
const gamesAfter = (ctx: QueryCtx, from: number, before = Infinity) =>
  ctx.db.query("games").withIndex("by_startedAt", (q) => q.gt("startedAt", from).lt("startedAt", before));

/** The games starting after `from`, up to `to`, in order of start: a day's at most, as each carries its
 *  Leaguepedia page. */
export const gamesBetween = (ctx: QueryCtx, from: number, to: number) =>
  ctx.db.query("games").withIndex("by_startedAt", (q) => q.gt("startedAt", from).lte("startedAt", to)).collect();

/** The first game starting after `from`, or null when no game is left. */
export const nextGame = (ctx: QueryCtx, from: number) => gamesAfter(ctx, from).first();

/** Why a sim-only call was refused: the deployment isn't marked as the sim (`FLOL_SIM=true`). */
export type SimRefusal = { rule: "notSim" };

/** Refuses every sim-only call, such as Next day and Play to end, on a deployment not marked as the sim:
 *  the real site's clock is the real time, and nothing moves it (#617). */
export function requireSim() {
  if (!isSim()) throw refuse<SimRefusal>({ rule: "notSim" });
}

/** The sim's clock row; null on a sim whose clock was never started. */
export const simClock = (ctx: QueryCtx) => ctx.db.query("simClock").unique();

/** The sim's moment, for what every page draws by it, such as the birthday cakes (spec/13, Birthday week); null on the
 *  real site, and on a sim whose clock isn't started, so no page breaks for it. Open to a visitor. */
export const simMoment = query({
  args: {},
  handler: async (ctx): Promise<number | null> => (isSim() ? ((await simClock(ctx))?.now ?? null) : null),
});

async function startedSimClock(ctx: QueryCtx) {
  requireSim();
  const clock = await simClock(ctx);
  if (clock === null) throw new Error("The sim's clock isn't started: run admin/clock:startSimClock.");
  return clock;
}

async function zoneOf(ctx: QueryCtx, name: string): Promise<string> {
  const competition = await competitionByName(ctx, name);
  if (competition === null) throw new Error(`No ${name} competition is stored.`);
  return competition.timeZone;
}
