// The one clock every server read and write takes its "now" from (#398; no spec file covers the sim yet):
// real time on the real site, the stored moment on the sim. On the sim an admin's Next day plays one
// match day, passing its deadline when it comes, and Play to end runs the rest without stopping.
import { v } from "convex/values";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { refuse } from "../refusal";
import { competitionByName } from "../world/season";
import { nextMidnight } from "../../shared/zone";

/** The deployment setting that makes a Convex project the sim: `true` there, unset on the real site. */
export const SIM_SETTING = "FLOL_SIM";

export const isSim = () => process.env[SIM_SETTING] === "true";

/** Now, in ms since the epoch: the real time, or on the sim its stored moment. A sim whose clock was
 *  never started is a broken setup, said so. */
export async function now(ctx: QueryCtx): Promise<number> {
  return isSim() ? (await startedSimClock(ctx)).now : Date.now();
}

/** Sets the sim's clock, such as to the start of its season after a wipe. */
export const startSimClock = internalMutation({
  args: { at: v.number() },
  handler: async (ctx, { at }) => {
    requireSim();
    const clock = await simClock(ctx);
    if (clock === null) await ctx.db.insert("simClock", { now: at });
    else await ctx.db.patch(clock._id, { now: at });
  },
});

/** Where a press moved the clock: from its old moment to its new one, or null when no game was left. */
export type ClockMove = { from: number; to: number | null };

/** One match day played: the clock moves to the end of the next day a game starts on, in the
 *  competition's zone, passing that day's deadline if it has one; unmoved when no game is left. */
export async function playNextDay(ctx: MutationCtx, competition: string): Promise<ClockMove> {
  const zone = await zoneOf(ctx, competition);
  const clock = await startedSimClock(ctx);
  const to = await nextMatchDayEnd(ctx, clock.now, zone);
  if (to !== null) await ctx.db.patch(clock._id, { now: to });
  return { from: clock.now, to };
}

/** Every match day left played: the clock moves to the end of the last day a game starts on. Only the
 *  last game is read: a season's games, each with its Leaguepedia page, are more than one mutation may. */
export async function playRest(ctx: MutationCtx, competition: string): Promise<ClockMove> {
  const zone = await zoneOf(ctx, competition);
  const clock = await startedSimClock(ctx);
  const last = await gamesAfter(ctx, clock.now).order("desc").first();
  const to = last === null ? null : nextMidnight(last.startedAt, zone);
  if (to !== null) await ctx.db.patch(clock._id, { now: to });
  return { from: clock.now, to };
}

/** The end of the next day after `from` that a game starts on, or null when no game is left. */
async function nextMatchDayEnd(ctx: QueryCtx, from: number, zone: string): Promise<number | null> {
  const next = await nextGame(ctx, from);
  return next === null ? null : nextMidnight(next.startedAt, zone);
}

/** The games starting after `from`, in order of start. */
const gamesAfter = (ctx: QueryCtx, from: number) => ctx.db.query("games").withIndex("by_startedAt", (q) => q.gt("startedAt", from));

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
