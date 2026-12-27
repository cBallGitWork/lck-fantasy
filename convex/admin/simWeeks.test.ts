// The sim's first two weeks played by Next day, as an admin presses it, on 2026's own games with
// Convex's limits on (#388): more managers than one scoring page holds, each scored once a week.
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { sum } from "../../shared/sum";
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
  const finish = () => t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);
  await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: MANAGERS }] });
  await finish();

  for (;;) {
    const at = await t.run(async (ctx) => (await ctx.db.query("simClock").unique())!.now);
    const played = await asAdmin(t).mutation(api.admin.sim.nextDay, { competition: SIM_PLAN.league, at });
    await finish();
    if (!("to" in played) || played.to === null) break;
  }

  const { points, overall, alerts, failed, states } = await t.run(async (ctx) => ({
    points: await ctx.db.query("entryGameweeks").collect(),
    overall: (await ctx.db.query("leagues").collect()).find((league) => league.kind === "overall")!._id,
    alerts: (await ctx.db.query("alerts").collect()).map((alert) => alert.message),
    failed: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.state.kind !== "success").map((job) => job.name),
    states: (await ctx.db.query("gameweeks").collect()).slice(0, 3).map((gameweek) => gameweek.state),
  }));
  expect({ alerts, failed }).toEqual({ alerts: [], failed: [] });
  expect(states).toEqual(["final", "final", "toCome"]);
  for (const gameweek of [1, 2]) {
    const week = points.filter((row) => row.gameweek === gameweek);
    expect(week).toHaveLength(MANAGERS);
    expect(new Set(week.map((row) => row.entry)).size).toBe(MANAGERS);
    expect(week.some((row) => row.points > 0)).toBe(true);
  }
  // The table kept as each week's points were stored, read a page at a time.
  const pageOf = async (page: number) => (await t.query(api.leagues.tablePage.leagueTablePage, { competition: SIM_PLAN.league, year: SIM_PLAN.year, league: overall, page }))!;
  const first = await pageOf(1);
  expect(first.size).toBe(MANAGERS);
  const ranked = [first, await pageOf(2), await pageOf(3)].flatMap((page) => page.runs.flat());
  expect(ranked.map((row) => row.rank)).toEqual(Array.from({ length: MANAGERS }, (_, i) => i + 1));
  for (const { entry, total } of ranked) expect(total).toBe(sum(points.filter((row) => row.entry === entry).map((row) => row.points)));
}, 600_000);
