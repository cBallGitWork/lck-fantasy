// The test managers' test world (testManagerStore.ts, testManagerDeadline.ts): data/lck's 2027 season
// with every LCK team stored as its feed would store it, and a run of test managers signed up. Its
// name's two dots keep it out of the deployment.
import { convexTest } from "convex-test";
import lckTeams from "../../data/lck/teams.json";
import { internal } from "../_generated/api";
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
