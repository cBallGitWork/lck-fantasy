// The test managers' test world (testManagerStore.ts, testManagerDeadline.ts): data/lck's 2027 season
// with every LCK team stored as its feed would store it, and a run of test managers signed up. Its
// name's two dots keep it out of the deployment.
import { convexTest } from "convex-test";
import { vi } from "vitest";
import lckTeams from "../../data/lck/teams.json";
import { MS_PER_HOUR } from "../../shared/time";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";

export const LCK = LCK_2027.competition.name;
export const YEAR = LCK_2027.year;

export async function world() {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    for (const team of lckTeams.teams) await ctx.db.insert("teams", { name: team.name, oeId: team.oeId });
  });
  await t.mutation(internal.world.season.loadSeason, {});
  return t;
}

export type World = Awaited<ReturnType<typeof world>>;

/** Signs up `managers` test managers into `competitions`, the first batch only: finish the scheduled
 *  runs for the rest. */
export const add = (t: World, managers: number, competitions = [LCK]) =>
  t.mutation(internal.admin.testManagerStore.addTestManagers, { year: YEAR, groups: [{ competitions, managers }] });

export const deadlineOf = (gameweek: number) => Date.parse(LCK_2027.gameweeks.find((one) => one.number === gameweek)!.deadline);

/** Test managers signed up on the sim before gameweek 1's deadline. */
export async function signedUp(managers: number) {
  const t = await world();
  await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) - MS_PER_HOUR });
  await add(t, managers);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const season = await t.run(async (ctx) => (await ctx.db.query("seasons").first())!._id);
  return { t, season };
}

/** The clock an hour before `gameweek`'s deadline: its transfers open, the one before it passed. */
export const hourBefore = (t: World, gameweek: number) => t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(gameweek) - MS_PER_HOUR });

/** The test managers' week for the gameweek open now: the first page's result, every page run. */
export async function play(t: World, season: Id<"seasons">) {
  const first = await t.mutation(internal.admin.testManagerDeadline.playTestManagers, { season });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  return first;
}
