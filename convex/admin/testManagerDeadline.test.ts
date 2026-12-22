import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { gameweeksOf } from "../gameweeks/gameweek";
import schema from "../schema";
import { squadProblems } from "../squads/squad";
import { storedWeek } from "../squads/storedWeek";
import { weekTransfers } from "../squads/weekStore.setup";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { sum } from "../../shared/sum";
import { MS_PER_HOUR } from "../../shared/time";
import { SIM_SETTING } from "./clock";
import { simLoadSteps } from "./simLoad";
import { add, world, type World } from "./testManagerStore.setup";

const deadlineOf = (gameweek: number) => Date.parse(LCK_2027.gameweeks.find((one) => one.number === gameweek)!.deadline);

/** Test managers signed up on the sim before gameweek 1's deadline. */
async function signedUp(managers: number) {
  const t = await world();
  await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) - MS_PER_HOUR });
  await add(t, managers);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const season = await t.run(async (ctx) => (await ctx.db.query("seasons").first())!._id);
  return { t, season };
}

/** The clock an hour before `gameweek`'s deadline: its transfers open, the one before it passed. */
const hourBefore = (t: World, gameweek: number) => t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(gameweek) - MS_PER_HOUR });

async function play(t: World, season: Id<"seasons">) {
  const first = await t.mutation(internal.admin.testManagerDeadline.playTestManagers, { season });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  return first;
}

/** Each test manager's week as stored for `gameweek`, his bank, his transfers and his buffs. */
const stored = (t: World, gameweek: number) =>
  t.run(async (ctx) => {
    const entries = await ctx.db.query("entries").collect();
    return Promise.all(
      entries.map(async (entry) => {
        const { squad, armband } = (await storedWeek(ctx, entry._id, gameweek))!;
        return {
        week: { squad, armband },
        bank: entry.bank!,
        transfers: await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
        buffs: await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
        // His −6s over the season so far.
        hits: sum(await Promise.all(LCK_2027.gameweeks.filter((one) => one.number <= gameweek).map(async (one) => (await weekTransfers(ctx, entry, one.number)).hits))),
        };
      }),
    );
  });

describe("test managers make their week at each deadline (#400)", () => {
  beforeEach(() => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("a season of every style through the saves: legal squads, money kept, transfers, a −6, buffs, no refusals", async () => {
    const { t, season } = await signedUp(30);
    for (const gameweek of LCK_2027.gameweeks.slice(1).map((one) => one.number)) {
      await hourBefore(t, gameweek);
      // The first page's; the rest are the scheduler's.
      expect(await play(t, season)).toEqual({ made: 10, gameweek });
      for (const { week, bank } of await stored(t, gameweek)) {
        expect(squadProblems(week.squad, LCK_2027.settings.squad)).toEqual([]);
        expect(bank).toBeGreaterThanOrEqual(0);
        expect(week.squad.starters.some((s) => s.pick.id === week.armband.captain && s.slot !== "coach")).toBe(true);
      }
    }
    const last = await stored(t, LCK_2027.gameweeks.at(-1)!.number);
    expect(last.some((one) => one.transfers.length > 0)).toBe(true);
    expect(last.some((one) => one.hits > 0)).toBe(true);
    expect(last.some((one) => one.buffs.length > 0)).toBe(true);
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
    // Two seconds alone; the full suite in parallel slows it past the default.
  }, 60_000);

  test("once a gameweek, however many presses fall before its deadline", async () => {
    const { t, season } = await signedUp(3);
    await hourBefore(t, 2);
    expect(await play(t, season)).toEqual({ made: 3, gameweek: 2 });
    expect(await play(t, season)).toEqual({ made: 0, gameweek: null });
  });

  test("a gameweek they picked their squad for at sign-up is left as it is", async () => {
    const { t, season } = await signedUp(3);
    expect(await play(t, season)).toEqual({ made: 0, gameweek: 1 });
  });

  test("Split 2 starts anew: each picks a whole team on its budget, no transfers (spec/03; #714)", async () => {
    const { t, season } = await signedUp(3);
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) if (row.number >= 3) await ctx.db.patch(row._id, { split: 2 });
    });
    await hourBefore(t, 3);
    expect(await play(t, season)).toEqual({ made: 3, gameweek: 3 });
    const picks = await t.run((ctx) => ctx.db.query("picks").collect());
    for (const { week, bank, transfers } of await stored(t, 3)) {
      expect(squadProblems(week.squad, LCK_2027.settings.squad)).toEqual([]);
      expect(bank).toBeGreaterThanOrEqual(0);
      expect(transfers).toEqual([]);
    }
    expect(picks.filter((row) => row.gameweek === 3)).toHaveLength(3 * 9);
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
  });

  test("a deadline's price move hands on to them: they make the week it opens", async () => {
    const { t, season } = await signedUp(3);
    await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) + 2 * MS_PER_HOUR });
    await t.action(internal.squads.priceMoveStore.movePrices, { season, gameweeks: [1], thenTestManagers: true });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const made = await t.run((ctx) => ctx.db.query("testManagerWeeks").collect());
    expect(made.map((row) => row.gameweek)).toEqual([2]);
  });
});

describe("test managers inside Convex's limits on the real 2026 season", () => {
  beforeEach(() => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("each gameweek's prices move and every page of test managers makes its week", async () => {
    const MANAGERS = 25;
    const t = convexTest({ schema, modules, transactionLimits: true });
    for (const step of simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
    await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: MANAGERS }] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const { season, gameweeks } = await t.run(async (ctx) => {
      const season = (await ctx.db.query("seasons").first())!._id;
      return { season, gameweeks: await gameweeksOf(ctx, season) };
    });
    // The season's first game is after gameweek 1's deadline, so they sign up for gameweek 2.
    const toMake = gameweeks.slice(2);
    for (const { number, deadline } of toMake) {
      await t.mutation(internal.admin.clock.startSimClock, { at: deadline - MS_PER_HOUR });
      await t.action(internal.squads.priceMoveStore.movePrices, { season, gameweeks: [number - 1] });
      // The first page throws here; each later one is the scheduler's, its failure read below.
      expect(await play(t, season)).toMatchObject({ gameweek: number });
    }
    const { pages, saved, alerts } = await t.run(async (ctx) => ({
      pages: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name === "admin/testManagerDeadline:playTestManagers"),
      saved: (await ctx.db.query("picks").collect()).filter((row) => row.gameweek > 2 && row.slot === "coach"),
      alerts: await ctx.db.query("alerts").collect(),
    }));
    expect(pages.length).toBeGreaterThanOrEqual(toMake.length);
    expect(pages.filter((job) => job.state.kind !== "success")).toEqual([]);
    expect(saved).toHaveLength(MANAGERS * toMake.length);
    expect(alerts.filter((alert) => alert.kind === "testManagerRefused")).toEqual([]);
  }, 600_000);
});
