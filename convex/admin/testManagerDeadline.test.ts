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
import { academyOf, LCK_2027, pickOfPrice, pricedPickOf } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { sum } from "../../shared/sum";
import { MS_PER_HOUR } from "../../shared/time";
import { SIM_SETTING } from "./clock";
import { simLoadSteps } from "./simLoad";
import { KNOCKOUT_RAISE } from "../signIn/store.setup";
import { EDGES } from "./testManagerEdges";
import { edgeOf } from "./testManagerRoll";
import { add, world, type World } from "./testManagerStore.setup";

/** How many of the next weeks decided name a Captain who isn't in the squad, so the lineup's save is refused. */
const badCaptains = vi.hoisted(() => ({ left: 0 }));
vi.mock("./testManagers", async (actual) => {
  const real = await actual<typeof import("./testManagers")>();
  const testManagerWeek: typeof real.testManagerWeek = (...args) => {
    const week = real.testManagerWeek(...args);
    if (badCaptains.left === 0) return week;
    badCaptains.left--;
    return { ...week, armband: { ...week.armband, captain: "nobody" } };
  };
  return { ...real, testManagerWeek };
});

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
        const { squad, armband } = (await storedWeek(ctx, entry._id, await gameweeksOf(ctx, entry.season), gameweek))!;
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

  test("each week refused raises its own alert, two in one run, the first emailed, and the rest carry on (#645)", async () => {
    const { t, season } = await signedUp(3);
    await hourBefore(t, 2);
    badCaptains.left = 2;
    expect(await t.mutation(internal.admin.testManagerDeadline.playTestManagers, { season })).toEqual({ made: 1, gameweek: 2 });
    const { alerts, managers } = await t.run(async (ctx) => ({ alerts: await ctx.db.query("alerts").collect(), managers: await ctx.db.query("managers").collect() }));
    expect(alerts.map(({ kind, names, email }) => ({ kind, names, email }))).toEqual([
      { kind: "testManagerRefused", names: [managers[0]!.account], email: "pending" },
      { kind: "testManagerRefused", names: [managers[1]!.account], email: undefined },
    ]);
    for (const [i, { message }] of alerts.entries()) {
      expect(message).toContain(`${managers[i]!.name}'s gameweek 2 was refused: `);
      expect(message).toContain("armbandOffStarters");
      expect(message).toMatch(/\((nothing saved|week partly saved: .+ kept)\)$/);
    }
  });

  test("a gameweek they picked their squad for at sign-up is left as it is", async () => {
    const { t, season } = await signedUp(3);
    expect(await play(t, season)).toEqual({ made: 0, gameweek: 1 });
  });

  test("Split 2 starts anew: each picks a whole team on its budget, no transfers (spec/03; #714)", async () => {
    const { t, season } = await signedUp(3);
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) if (row.number >= 3) await ctx.db.patch(row._id, { split: 2 });
      // Split 2 starts on fresh prices (spec/02, Price moves): Split 1's first again, from gameweek 3.
      for (const row of await ctx.db.query("prices").collect()) {
        if (row.fromGameweek === 1) await ctx.db.insert("prices", { season: row.season, ...pricedPickOf(pickOfPrice(row)), won: row.won, ...academyOf(row), fromGameweek: 3 });
      }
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

  test("with no money left, a knockout week's ₩10m raise is theirs to spend, down to −₩10m, and a regular week's bank stays at zero or more (spec/10, Knockouts)", async () => {
    /** Ten broke test managers' gameweek 2, a knockout one when `raise` is set; each bank as stored after it. */
    const banksAfter = async (raise: number | null) => {
      const { t, season } = await signedUp(10);
      await t.run(async (ctx) => {
        const row = (await ctx.db.get(season))!;
        if (raise !== null) {
          await ctx.db.patch(season, { stages: [{ name: "Playoffs", split: 1, teamCap: 3, budget: row.settings.budget! + raise, unlimitedTransfers: false }] });
          for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number >= 2) await ctx.db.patch(gameweek._id, { stage: "Playoffs" });
        }
        for (const entry of await ctx.db.query("entries").collect()) await ctx.db.patch(entry._id, { bank: 0 });
      });
      await hourBefore(t, 2);
      expect(await play(t, season)).toEqual({ made: 10, gameweek: 2 });
      expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
      return (await stored(t, 2)).map(({ bank }) => bank);
    };
    const knockout = await banksAfter(KNOCKOUT_RAISE);
    expect(knockout.some((bank) => bank < 0)).toBe(true);
    for (const bank of knockout) expect(bank).toBeGreaterThanOrEqual(-KNOCKOUT_RAISE);
    for (const bank of await banksAfter(null)) expect(bank).toBeGreaterThanOrEqual(0);
  }, 60_000);

  test("a deadline's price move hands on to them: they make the week it opens", async () => {
    const { t, season } = await signedUp(3);
    await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) + 2 * MS_PER_HOUR });
    await t.action(internal.squads.priceMoveStore.movePrices, { season, gameweeks: [1], then: { points: [], testManagers: true } });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const made = await t.run((ctx) => ctx.db.query("testManagerWeeks").collect());
    expect(made.map((row) => row.gameweek)).toEqual([2]);
  });
});

describe("test managers on a real site play each week after its price move (#890)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** The deadline job's minute run, and all it books. */
  const job = async (t: World) => {
    await t.mutation(internal.squads.priceMoveStore.moveDuePrices, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const state = (t: World) =>
    t.run(async (ctx) => ({
      moves: (await ctx.db.query("priceMoves").collect()).map((row) => row.gameweek),
      made: (await ctx.db.query("testManagerWeeks").collect()).map((row) => row.gameweek),
      lineups: (await ctx.db.query("picks").collect()).filter((row) => row.gameweek === 2 && row.slot === "coach").length,
      runs: (await ctx.db.system.query("_scheduled_functions").collect()).filter((one) => one.name === "admin/testManagerDeadline:playTestManagers").length,
    }));

  test("once the move is stored and transfers open, each makes his week, once however many minutes run", async () => {
    vi.setSystemTime(deadlineOf(1) - MS_PER_HOUR);
    const t = await world();
    await add(t, 3);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    // Gameweek 2's transfers open an hour after gameweek 1's deadline: the move runs, they wait.
    vi.setSystemTime(deadlineOf(1) + MS_PER_HOUR / 2);
    await job(t);
    await job(t);
    expect(await state(t)).toEqual({ moves: [1], made: [], lineups: 0, runs: 0 });
    vi.setSystemTime(deadlineOf(1) + 2 * MS_PER_HOUR);
    await job(t);
    await job(t);
    expect(await state(t)).toEqual({ moves: [1], made: [2], lineups: 3, runs: 1 });
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
  });

  test("a site with no test managers books no run", async () => {
    const t = await world();
    vi.setSystemTime(deadlineOf(1) + 2 * MS_PER_HOUR);
    await job(t);
    await job(t);
    expect(await state(t)).toEqual({ moves: [1], made: [], lineups: 0, runs: 0 });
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
      // A Limitless week is saved in a squad of its own, the ordinary one left as it was (spec/06).
      saved: [...(await ctx.db.query("picks").collect()), ...(await ctx.db.query("limitlessPicks").collect())].filter((row) => row.gameweek > 2 && row.slot === "coach"),
      alerts: await ctx.db.query("alerts").collect(),
    }));
    expect(pages.length).toBeGreaterThanOrEqual(toMake.length);
    expect(pages.filter((job) => job.state.kind !== "success")).toEqual([]);
    // Test manager 15 goes quiet from gameweek 3: he saves none of them; 16 to 19 play their edges.
    expect(edgeOf(15, EDGES.cycle)).toBe("goneQuiet");
    expect(saved).toHaveLength((MANAGERS - 1) * toMake.length);
    expect(alerts.filter((alert) => alert.kind === "testManagerRefused" || alert.kind === "ruleBreakAllowed")).toEqual([]);
  }, 600_000);
});
