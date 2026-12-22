// The sim's first two weeks played by Next day, as an admin presses it, on 2026's own games with
// Convex's limits on (#388): more managers than one scoring page holds, each scored once a week.
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { sum } from "../../shared/sum";
import { MS_PER_HOUR } from "../../shared/time";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2026_SIM, SIM_PLAN } from "../world/simSeason";
import { asAdmin } from "./access.setup";
import { SIM_SETTING } from "./clock";
import { simLoadSteps } from "./simLoad";

/** One more than a page of managers, so every scoring run turns a page. */
const MANAGERS = ENTRIES_PER_PAGE + 1;
/** What one Convex mutation may write: `convex-test` alone would allow twice as much. */
const WRITE_LIMIT_BYTES = 8 * 1024 * 1024;
/** The test managers' runs are more than `convex-test`'s 100 a wait. */
const MAX_RUNS = 100_000;

const deadlineOf = (number: number) => Date.parse(LCK_2026_SIM.gameweeks.find((gameweek) => gameweek.number === number)!.deadline);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test("two weeks of Next day score every manager once a week, and Overall's totals are the weeks' sums", async () => {
  vi.stubEnv(SIM_SETTING, "true");
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const t = convexTest({ schema, modules, transactionLimits: { bytesWritten: WRITE_LIMIT_BYTES } });
  const weekThree = deadlineOf(3);
  const rows = OE_2026_ROWS.filter((row) => Date.parse(`${row.date!.replace(" ", "T")}Z`) < weekThree);
  for (const step of simLoadSteps(rows, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
  // The load leaves the clock after gameweek 1's deadline, when nobody signing up scores in it.
  await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) - MS_PER_HOUR });
  const finish = () => t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);
  await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: MANAGERS }] });
  await finish();

  for (;;) {
    const at = await t.run(async (ctx) => (await ctx.db.query("simClock").unique())!.now);
    const played = await asAdmin(t).mutation(api.admin.sim.nextDay, { competition: SIM_PLAN.league, at });
    await finish();
    if (!("to" in played) || played.to === null) break;
  }

  const { points, overall, alerts, failed } = await t.run(async (ctx) => {
    // Nothing turns a gameweek final yet (#758), and a table holds only managers whose first is.
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number <= 2) await ctx.db.patch(gameweek._id, { state: "final" });
    return {
      points: await ctx.db.query("entryGameweeks").collect(),
      overall: (await ctx.db.query("leagues").collect()).find((league) => league.kind === "overall")!._id,
      alerts: (await ctx.db.query("alerts").collect()).map((alert) => alert.message),
      failed: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.state.kind !== "success").map((job) => job.name),
    };
  });
  expect({ alerts, failed }).toEqual({ alerts: [], failed: [] });
  for (const gameweek of [1, 2]) {
    const week = points.filter((row) => row.gameweek === gameweek);
    expect(week).toHaveLength(MANAGERS);
    expect(new Set(week.map((row) => row.entry)).size).toBe(MANAGERS);
    expect(week.some((row) => row.points > 0)).toBe(true);
  }
  const table = await t.query(api.leagues.standings.leagueStandings, { competition: SIM_PLAN.league, year: SIM_PLAN.year, league: overall });
  expect(table!.rows).toHaveLength(MANAGERS);
  for (const { entry, total } of table!.rows) expect(total).toBe(sum(points.filter((row) => row.entry === entry).map((row) => row.points)));
}, 600_000);
