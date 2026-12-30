import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import type { WithoutSystemFields } from "convex/server";
import type { Doc, Id } from "../_generated/dataModel";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { askingUnder, stepFor } from "../following/page";
import { createPrivateLeagueFor } from "../leagues/privateLeagues";
import { entryOf } from "../signIn/store";
import { LCK_2027, requireSeasonById } from "../world/season";
import { SIM_SETTING } from "./clock";
import { ConvexError } from "convex/values";
import { EDGES, refusedRule } from "./testManagerEdges";
import { edgeOf, testManagerAccount } from "./testManagerRoll";
import { add, world, type World } from "./testManagerStore.setup";
import { TEST_MANAGER_EDGES, type TestManagerEdge } from "./testManagers";

/** Each lineup save's account and moment; while `letThrough` is set, one sent after the deadline is
 *  let through, as a broken deadline check would. */
const saves = vi.hoisted(() => ({
  lineups: [] as { account: string; at: number }[],
  letThrough: false,
}));
vi.mock("../squads/weekStore", async (actual) => {
  const real = await actual<typeof import("../squads/weekStore")>();
  const saveLineupFor: typeof real.saveLineupFor = async (ctx, saver, args) => {
    saves.lineups.push({ account: saver.account, at: saver.at });
    const deadline = Date.parse(
      LCK_2027.gameweeks.find((one) => one.number === args.gameweek)!.deadline,
    );
    if (saves.letThrough && saver.at >= deadline) return;
    return real.saveLineupFor(ctx, saver, args);
  };
  return { ...real, saveLineupFor };
});

const deadlineOf = (gameweek: number) =>
  Date.parse(
    LCK_2027.gameweeks.find((one) => one.number === gameweek)!.deadline,
  );

/** Test manager `n` of the first cycle testing `edge`. */
const first = (edge: TestManagerEdge) =>
  EDGES.cycle - TEST_MANAGER_EDGES.length + TEST_MANAGER_EDGES.indexOf(edge);
/** The same edge's tester in the second cycle. */
const second = (edge: TestManagerEdge) => first(edge) + EDGES.cycle;

/** Two cycles of test managers signed up on the sim before gameweek 1's deadline, their leagues made. */
async function signedUp() {
  const t = await world();
  await t.mutation(internal.admin.clock.startSimClock, {
    at: deadlineOf(1) - MS_PER_HOUR,
  });
  await add(t, 2 * EDGES.cycle);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  // One cheer line that fits any week, approved (spec/14, Lines).
  await t.run((ctx) =>
    ctx.db.insert("cheerLines", {
      line: "any-1",
      kind: "cheer",
      text: "Nice week, {team}",
      trigger: "any",
      weight: 1,
      approved: true,
    }),
  );
  const season = await t.run(
    async (ctx) => (await ctx.db.query("seasons").first())!._id,
  );
  // Two cycles make one league of everyone: three more by test manager 0, for the social ones to join.
  await t.run(async (ctx) => {
    const found = await requireSeasonById(ctx, season, "test");
    const entry = (await entryOf(ctx, testManagerAccount(0), season))!;
    for (const name of ["Spare One", "Spare Two", "Spare Three"]) {
      const made = await createPrivateLeagueFor(
        ctx,
        { account: testManagerAccount(0), entry, ...found },
        { name, startGameweek: 2 },
      );
      await ctx.db.insert("testManagerLeagues", {
        season,
        league: made.league,
        maker: 0,
      });
    }
  });
  return { t, season };
}

/** Gameweek `gameweek` made, the clock an hour before its deadline. */
async function make(t: World, season: Id<"seasons">, gameweek: number) {
  await t.mutation(internal.admin.clock.startSimClock, {
    at: deadlineOf(gameweek) - MS_PER_HOUR,
  });
  await t.mutation(internal.admin.testManagerDeadline.playTestManagers, {
    season,
  });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
}

/** Test manager `n`'s rows: his entry, his gameweeks' coach picks, his buffs, his leagues, his follows and cheers. */
const rowsOf = (t: World, n: number) =>
  t.run(async (ctx) => {
    const manager = (await ctx.db
      .query("managers")
      .withIndex("by_account", (q) => q.eq("account", testManagerAccount(n)))
      .unique())!;
    const entry = (await ctx.db
      .query("entries")
      .withIndex("by_manager", (q) => q.eq("manager", manager._id))
      .first())!;
    return {
      weeks: (await ctx.db.query("picks").collect())
        .filter((row) => row.entry === entry._id && row.slot === "coach")
        .map((row) => row.gameweek),
      buffs: (
        await ctx.db
          .query("buffPlays")
          .withIndex("by_entry", (q) => q.eq("entry", entry._id))
          .collect()
      ).map((row) => row.gameweek),
      leagues: (
        await ctx.db
          .query("leagueEntries")
          .withIndex("by_entry", (q) => q.eq("entry", entry._id))
          .collect()
      ).length,
      follows: (
        await ctx.db
          .query("follows")
          .withIndex("by_follower", (q) => q.eq("follower", manager._id))
          .collect()
      ).map(({ accepted }) => accepted),
      cheers: (await ctx.db.query("cheers").collect())
        .filter((row) => row.from === manager._id)
        .map(({ gameweek, kind }) => ({ gameweek, kind })),
    };
  });

describe("test managers who test the edges (spec/15, Test managers)", () => {
  beforeEach(() => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    saves.lineups = [];
    saves.letThrough = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("the last five of every cycle test one edge each; the rest play plainly", () => {
    expect(
      Array.from({ length: EDGES.cycle }, (_, n) => edgeOf(n, EDGES.cycle)),
    ).toEqual([
      ...Array(EDGES.cycle - TEST_MANAGER_EDGES.length).fill(undefined),
      ...TEST_MANAGER_EDGES,
    ]);
    const sim = Array.from({ length: 1000 }, (_, n) => edgeOf(n, EDGES.cycle));
    for (const edge of TEST_MANAGER_EDGES)
      expect(sim.filter((one) => one === edge)).toHaveLength(
        1000 / EDGES.cycle,
      );
  });

  test("each plays his edge over three weeks, with no refusals and every rule-breaker's try refused", async () => {
    const { t, season } = await signedUp();
    const leaguesAtStart = (await rowsOf(t, first("social"))).leagues;
    for (const gameweek of [2, 3, 4]) await make(t, season, gameweek);

    // Gone quiet: his week 2, then nothing from week 3; a plain manager makes all three.
    expect(
      (await rowsOf(t, first("goneQuiet"))).weeks.filter((gw) => gw > 1),
    ).toEqual([2]);
    expect((await rowsOf(t, 0)).weeks.filter((gw) => gw > 1).sort()).toEqual([
      2, 3, 4,
    ]);

    // Buff spammer: each of the split's two buffs at the first chance, weeks 2 and 3; none left for week 4.
    expect(LCK_2027.settings.buffs.every((buff) => buff.perSplit === 1)).toBe(
      true,
    );
    expect((await rowsOf(t, first("buffSpammer"))).buffs.sort()).toEqual(
      [2, 3].slice(0, LCK_2027.settings.buffs.length),
    );

    // Late panicker: each week saved in its deadline's last 15 minutes; everyone else at the clock's hour before.
    for (const gameweek of [2, 3, 4]) {
      const inWeek = saves.lineups.filter(
        ({ at }) =>
          at > deadlineOf(gameweek) - 2 * MS_PER_HOUR &&
          at <= deadlineOf(gameweek) + MS_PER_MINUTE,
      );
      const late = inWeek.filter(
        ({ account }) => account === testManagerAccount(first("latePanicker")),
      );
      expect(late).toHaveLength(1);
      expect(late[0]!.at).toBeGreaterThanOrEqual(
        deadlineOf(gameweek) - EDGES.lastMinutes * MS_PER_MINUTE,
      );
      expect(late[0]!.at).toBeLessThan(deadlineOf(gameweek));
      // Rule-breaker: his lineup sent once more a minute after the deadline.
      const broken = inWeek.filter(
        ({ account, at }) =>
          account === testManagerAccount(first("ruleBreaker")) &&
          at > deadlineOf(gameweek),
      );
      expect(broken).toHaveLength(1);
    }

    // Social: the two social managers follow each other, one cheer a week once accepted, and two leagues more.
    const social = await rowsOf(t, first("social"));
    expect(social.follows).toEqual([true]);
    expect((await rowsOf(t, second("social"))).follows).toEqual([true]);
    expect(social.cheers.length).toBeGreaterThan(0);
    expect(new Set(social.cheers.map((one) => one.gameweek)).size).toBe(
      social.cheers.length,
    );
    expect(social.leagues).toBe(leaguesAtStart + EDGES.leagueJoins);

    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
  }, 120_000);

  test("a real manager's requests are accepted at the next made week, by a plain test manager and one gone quiet", async () => {
    const { t, season } = await signedUp();
    for (const gameweek of [2, 3]) await make(t, season, gameweek);
    const quiet = first("goneQuiet");
    // Jo, a real manager with a team, asks to follow test manager 0, who plays plainly, and the quiet one.
    const jo = await t.run(async (ctx) => {
      const manager = await ctx.db.insert("managers", {
        account: "jo",
        country: "South Korea",
        agreed: { at: 0, version: "test" },
      });
      // Her team: test manager 1's, copied without its system fields.
      const source = (await entryOf(ctx, testManagerAccount(1), season))!;
      const entry = Object.fromEntries(
        Object.entries(source).filter(([key]) => !key.startsWith("_")),
      ) as WithoutSystemFields<Doc<"entries">>;
      await ctx.db.insert("entries", { ...entry, manager, teamName: "Jo's Rift" });
      const { followCap } = (await ctx.db.get(season))!.settings;
      for (const n of [0, quiet]) {
        const theirs = (await entryOf(ctx, testManagerAccount(n), season))!;
        await stepFor(ctx, manager, theirs._id, askingUnder(followCap));
      }
      return manager;
    });
    const joFollows = () =>
      t.run(async (ctx) =>
        (
          await ctx.db
            .query("follows")
            .withIndex("by_follower", (q) => q.eq("follower", jo))
            .collect()
        ).map(({ accepted }) => accepted),
      );
    expect(await joFollows()).toEqual([false, false]);

    await make(t, season, 4);
    expect(await joFollows()).toEqual([true, true]);
    // He still saves no week of his own.
    expect((await rowsOf(t, quiet)).weeks.filter((gw) => gw > 2)).toEqual([]);
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toEqual([]);
  }, 120_000);

  test("a rule-breaker's try that goes through is an alert naming him", async () => {
    const { t, season } = await signedUp();
    saves.letThrough = true;
    await make(t, season, 2);
    const alerts = await t.run((ctx) => ctx.db.query("alerts").collect());
    expect(alerts.map(({ kind, names }) => ({ kind, names }))).toEqual(
      [first("ruleBreaker"), second("ruleBreaker")].map((n) => ({
        kind: "ruleBreakAllowed",
        names: [testManagerAccount(n)],
      })),
    );
    expect(alerts[0]!.message).toContain(
      "lineup after the deadline in gameweek 2 went through",
    );
  }, 120_000);
});

describe("the rule a rule-breaker's try was refused for", () => {
  const refusing = (error: unknown) => async () => {
    throw error;
  };

  test("is the refusal's rule, null when it went through, and undefined when the refusal names none", async () => {
    expect(await refusedRule(async () => {})).toBeNull();
    expect(
      await refusedRule(refusing(new ConvexError({ rule: "overBudget" }))),
    ).toBe("overBudget");
    expect(await refusedRule(refusing(new ConvexError("No.")))).toBeUndefined();
    expect(
      await refusedRule(refusing(new ConvexError({ message: "No." }))),
    ).toBeUndefined();
    await expect(refusedRule(refusing(new Error("broken")))).rejects.toThrow(
      "broken",
    );
  });
});
