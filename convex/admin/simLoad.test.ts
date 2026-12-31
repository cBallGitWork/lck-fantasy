import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027, LEC_2027 } from "../world/season";
import LEC_SCHEDULE from "../../data/lec/schedule-2027.json";
import { runStart, SIM_SETTING } from "./clock";
import { seasonLoadSteps } from "./simLoad";

describe("a real season loaded onto a site (#893)", () => {
  /** An empty deployment, each of the LEC's steps run on it, the test managers' first batch only. */
  async function loaded() {
    const t = convexTest(schema, modules);
    const run = async () => {
      for (const { fn, args } of seasonLoadSteps(LEC_2027).steps) await t.mutation(fn, args);
    };
    await run();
    const stored = () =>
      t.run(async (ctx) => ({
        competitions: await ctx.db.query("competitions").collect(),
        seasons: await ctx.db.query("seasons").collect(),
        gameweeks: await ctx.db.query("gameweeks").collect(),
        teams: await ctx.db.query("teams").collect(),
        prices: await ctx.db.query("prices").collect(),
        managers: await ctx.db.query("managers").collect(),
        entries: await ctx.db.query("entries").collect(),
        picks: await ctx.db.query("picks").collect(),
      }));
    return { t, run, stored };
  }

  test("the LEC's stores its season, its ten teams and its test managers, with no LCK season and before any game", async () => {
    const { stored } = await loaded();
    const { competitions, seasons, gameweeks, teams, prices, entries } = await stored();
    expect(competitions.map(({ name }) => name)).toEqual(["LEC"]);
    expect(seasons.map(({ year }) => year)).toEqual([2027]);
    expect(gameweeks).toHaveLength(LEC_2027.gameweeks.length);
    expect(teams.map(({ name }) => name).sort()).toEqual(["Fnatic", "G2 Esports", "GIANTX", "Karmine Corp", "Movistar KOI", "Natus Vincere", "SK Gaming", "Shifters", "Team Heretics", "Team Vitality"]);
    expect(prices).toHaveLength(LEC_2027.prices[0]!.picks.length);
    expect(entries).toHaveLength(10);
  }, 60_000);

  test("run again, it changes nothing", async () => {
    const { run, stored } = await loaded();
    const before = await stored();
    await run();
    expect(await stored()).toEqual(before);
  }, 60_000);

  test("it says what it is about to load", () => {
    expect(seasonLoadSteps(LEC_2027).about).toEqual([
      expect.stringContaining("the LEC's 2027 season"),
      expect.stringContaining("10 teams: FNC, G2"),
      expect.stringContaining("test managers"),
    ]);
  });

  describe("its series, from its schedule file (Craig, 31 Dec 2026: the LEC on staging showed no opponents)", () => {
    afterEach(() => vi.unstubAllEnvs());

    /** The LEC's season and schedule loaded twice, on a sim site or the real one. */
    async function withSchedule(sim: boolean) {
      if (sim) vi.stubEnv(SIM_SETTING, "true");
      const t = convexTest(schema, modules);
      if (sim) await t.mutation(internal.admin.clock.startSimClock, { at: runStart([Date.parse(LEC_2027.gameweeks[0]!.deadline)]) });
      const steps = seasonLoadSteps(LEC_2027, LEC_SCHEDULE).steps.filter(({ label }) => !label.startsWith("test managers"));
      for (const { fn, args } of [...steps, ...steps]) await t.mutation(fn, args);
      return t;
    }

    test("on a sim site each week lists its own once, though loaded twice, and none is booked to be read", async () => {
      const t = await withSchedule(true);
      for (const { number } of LEC_2027.gameweeks) {
        const listed = await t.query(api.gameweeks.liveWeek.weekSchedule, { competition: "LEC", year: 2027, gameweek: number });
        const inFile = LEC_SCHEDULE.series.filter((one) => one.week === number);
        expect(listed.map(({ teams, startsAt }) => [startsAt, ...teams])).toEqual(inFile.map(({ start, teams }) => [Date.parse(start), ...teams]));
      }
      const schedule = await t.query(api.gameweeks.seasonSchedule.seasonSchedule, { competition: "LEC", year: 2027 });
      expect(schedule!.listed).toHaveLength(LEC_SCHEDULE.series.length);
      expect(await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect())).toEqual([]);
    });

    test("the real site stores none, as its league page lists them", async () => {
      const t = await withSchedule(false);
      expect(await t.run((ctx) => ctx.db.query("scheduledSeries").collect())).toEqual([]);
    });
  });

  test("a season file with made-up or finished weeks is refused, such as the LCK's 2027 one", () => {
    expect(() => seasonLoadSteps(LCK_2027)).toThrow("marked made up, and gameweeks 1, 2, 3 aren't still to come");
    const finished = { ...LEC_2027, gameweeks: LEC_2027.gameweeks.map((week, i) => (i === 0 ? { ...week, state: "final" as const } : week)) };
    expect(() => seasonLoadSteps(finished)).toThrow("gameweeks 1 aren't still to come");
  });

  test("a stage's list naming a team that isn't the season's is refused before anything is stored", () => {
    const [first, ...others] = LEC_2027.stages!;
    expect(() => seasonLoadSteps({ ...LEC_2027, stages: [{ ...first!, teams: ["G2", "T1"] }, ...others] })).toThrow(`split ${first!.split}'s ${first!.name} names T1, no team of the season's`);
    expect(() => seasonLoadSteps({ ...LEC_2027, stages: [{ ...first!, teams: ["G2", "FNC"] }, ...others] })).not.toThrow();
  });

  describe("after Winter's closed test, Spring is the public game (spec/15, Where; #1327)", () => {
    /** The LEC's file with Spring's first week added after Winter's, its sign-up shut or open. */
    const stages = LEC_2027.stages!;
    const withSpring = (signUpOpen: boolean): typeof LEC_2027 => ({
      ...LEC_2027,
      splits: [...LEC_2027.splits, { number: 2, name: "Spring" }],
      stages: [...stages, { ...stages[0]!, split: 2 }],
      gameweeks: [...LEC_2027.gameweeks, { number: LEC_2027.gameweeks.length + 1, split: 2, deadline: "2027-04-10T15:45:00Z", state: "toCome", stage: stages[0]!.name }],
      settings: { ...LEC_2027.settings, signUpOpen },
    });
    beforeEach(() => {
      // The week after the wipe: Winter's deadlines gone, Spring's first still to come.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(Date.parse("2027-03-16T12:00:00Z"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    test("loaded with sign-up shut, then again with it open, no test manager signs up, and the load says why", async () => {
      const t = convexTest(schema, modules);
      const answers = [];
      for (const signUpOpen of [false, true]) {
        for (const { fn, args } of seasonLoadSteps(withSpring(signUpOpen)).steps) answers.push(await t.mutation(fn, args));
      }
      expect(await t.run((ctx) => ctx.db.query("entries").collect())).toEqual([]);
      expect(answers).toContainEqual(expect.objectContaining({ added: 0, note: "no test managers in the LEC: the week open now isn't in a closed test" }));
    }, 60_000);
  });

  test("a season file with no closed test split gets no test managers, sign-up shut or not", () => {
    const shut = { ...LEC_2027, splits: [{ number: 1, name: "Winter" }] };
    expect(seasonLoadSteps(shut).steps.map(({ fn }) => fn)).not.toContain(internal.admin.testManagerStore.addTestManagers);
    expect(seasonLoadSteps(shut).about[2]).toBe("no test managers: none of its splits is a closed test");
  });

  test("a season open to everyone gets no test managers: they never play the public game (spec/15, Where)", () => {
    const open = { ...LEC_2027, settings: { ...LEC_2027.settings, signUpOpen: true } };
    expect(seasonLoadSteps(open).steps.map(({ fn }) => fn)).not.toContain(internal.admin.testManagerStore.addTestManagers);
    expect(seasonLoadSteps(open).steps).toHaveLength(2);
  });
});
