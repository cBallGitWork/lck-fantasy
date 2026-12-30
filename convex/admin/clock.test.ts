import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { SPEC_FINAL } from "../world/world.fixture";
import { LCK_2027, type SeasonFile } from "../world/season";
import { isFinalSeries } from "../world/series";
import schema from "../schema";
import { openGameweek as openGameweekAt } from "../gameweeks/gameweek";
import { dropKeptSettings } from "../gameweeks/gameweek.setup";
import { modules } from "../test.setup";
import { refusal } from "../refusal.setup";
import { now as clockNow, playNextDay, playToNextStop, playToWeekEnd, SIM_SETTING } from "./clock";
import { MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";

const clock = internal.admin.clock;
const LCK = "LCK";

/** A moment on a made-up season's day, in KST (UTC+9): day 1 is Wed 13 Jan 2027. */
const kst = (day: number, hour: number, minute = 0) => Date.UTC(2027, 0, 12 + day, hour - 9, minute);

// Gameweek 1's deadline is day 1 at 16:45; its series are day 1 at 17:00 and day 3 at 17:00, each one
// game of an hour. Gameweek 2's deadline is day 8.
const SEASON: SeasonFile = {
  ...LCK_2027,
  gameweeks: [
    { number: 1, split: 1, deadline: new Date(kst(1, 16, 45)).toISOString(), state: "toCome" },
    { number: 2, split: 1, deadline: new Date(kst(8, 16, 45)).toISOString(), state: "toCome" },
  ],
};
const GAME_STARTS = [kst(1, 17), kst(3, 17)];

afterEach(() => vi.unstubAllEnvs());

type Test = ReturnType<typeof convexTest>;
/** Now, and Next day's and one of Play to end's moves (the clock's new moment), run as the Sim page's presses
 *  run them, without the replay. */
const nowOf = (t: Test) => t.run((ctx) => clockNow(ctx));
const nextDay = async (t: Test) => (await t.run((ctx) => playNextDay(ctx, LCK))).to;
const weekEnd = async (t: Test) => (await t.run((ctx) => playToWeekEnd(ctx, LCK))).to;
const playOn = async (t: Test) => (await t.run((ctx) => playToNextStop(ctx, LCK))).to;

async function sim() {
  vi.stubEnv(SIM_SETTING, "true");
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data: SEASON });
  const teams = await t.run(async (ctx) => [
    await ctx.db.insert("teams", { name: "T1", oeId: "oe-t1" }),
    await ctx.db.insert("teams", { name: "Gen.G", oeId: "oe-gen" }),
  ]);
  const series = await t.run(async (ctx) => {
    const ids: Id<"series">[] = [];
    for (const [i, startedAt] of GAME_STARTS.entries()) {
      const line = (team: Id<"teams">, won: boolean) => ({ team, won, firstTower: won, drakes: 0, barons: 0, elders: 0 });
      const game = await ctx.db.insert("games", {
        oeId: `game-${i}`,
        pair: teams.join("|"),
        gameNumber: 1,
        startedAt,
        patch: "27.1",
        lengthSeconds: MS_PER_HOUR / MS_PER_SECOND,
        complete: true,
        winner: teams[0]!,
        blue: line(teams[0]!, true),
        red: line(teams[1]!, false),
      });
      ids.push(await ctx.db.insert("series", { firstGame: game, teams, score: [1, 0], endedAt: startedAt + MS_PER_HOUR, settledStatsIn: true, waiting: [] }));
    }
    return ids;
  });
  await t.mutation(clock.startSimClock, { at: kst(0, 12) });
  const now = () => nowOf(t);
  const openGameweek = async () => {
    const gameweeks = await t.run((ctx) => ctx.db.query("gameweeks").collect());
    return openGameweekAt(gameweeks, await now())?.number ?? null;
  };
  const isFinal = async (id: Id<"series">) => {
    const row = (await t.run((ctx) => ctx.db.get(id)))!;
    return isFinalSeries({ ...row, listed: null }, SPEC_FINAL, await now());
  };
  return { t, series, now, openGameweek, isFinal };
}

describe("the sim's clock (#398)", () => {
  test("Next day plays one match day at a time, through a deadline and a series turning final", async () => {
    const { t, series, now, openGameweek, isFinal } = await sim();
    expect(await now()).toBe(kst(0, 12));
    expect(await openGameweek()).toBe(1);

    // Day 1: gameweek 1's deadline passes and its first series plays; it ends at 18:00, final at 21:00.
    expect(await nextDay(t)).toBe(kst(2, 0));
    expect(await now()).toBe(kst(2, 0));
    expect(await openGameweek()).toBe(2);
    expect(await isFinal(series[0]!)).toBe(true);
    expect(await isFinal(series[1]!)).toBe(false);

    // Day 2 has no game: the next press plays day 3.
    expect(await nextDay(t)).toBe(kst(4, 0));
    expect(await isFinal(series[1]!)).toBe(true);

    // No game left: the clock stays.
    expect(await nextDay(t)).toBeNull();
    expect(await now()).toBe(kst(4, 0));
  });

  test("Play to end stops after each deadline's day, then at the last match day's end (#768)", async () => {
    const { t, now } = await sim();
    expect(await playOn(t)).toBe(kst(2, 0));
    // Gameweek 2's deadline is after the last game, so the season's end comes first.
    expect(await playOn(t)).toBe(kst(4, 0));
    // No game left: the clock stays.
    expect(await playOn(t)).toBeNull();
    expect(await now()).toBe(kst(4, 0));
  });

  test("End of week stops after the week's last match day, before the next deadline (Craig, 23 Dec 2026)", async () => {
    const { t, series, now, openGameweek, isFinal } = await sim();
    // Gameweek 2's deadline just after the second series starts: a day's end would pass it.
    const second = async (deadline: number) => t.run(async (ctx) => {
      const row = (await ctx.db.query("gameweeks").collect()).find((gameweek) => gameweek.number === 2)!;
      await ctx.db.patch(row._id, { deadline });
    });
    await second(kst(3, 16, 45));
    expect(await weekEnd(t)).toBe(kst(2, 0));
    expect(await openGameweek()).toBe(2);
    expect(await isFinal(series[1]!)).toBe(false);
    await second(kst(3, 20));
    expect(await weekEnd(t)).toBe(kst(3, 20) - 1);
    expect(await openGameweek()).toBe(2);
    // No game left: the clock stays.
    expect(await weekEnd(t)).toBeNull();
    expect(await now()).toBe(kst(3, 20) - 1);
  });

  test("End of week plays every day of the week in one press", async () => {
    const { t, series, isFinal } = await sim();
    expect(await weekEnd(t)).toBe(kst(4, 0));
    expect(await isFinal(series[1]!)).toBe(true);
  });

  const [DAY_1_ENDS, WINDOW_OPENS, DAY_3_ENDS] = [kst(2, 0), kst(2, 16, 45), kst(4, 0)];
  test.each([
    { name: "Next day", play: nextDay, stops: [DAY_1_ENDS, WINDOW_OPENS, DAY_3_ENDS] },
    { name: "End of week", play: weekEnd, stops: [WINDOW_OPENS, DAY_3_ENDS] },
    { name: "Play to end", play: playOn, stops: [DAY_1_ENDS, WINDOW_OPENS, DAY_3_ENDS] },
  ])("$name stops as a later split's window opens, before its deadline (#768)", async ({ play, stops }) => {
    const { t } = await sim();
    // Gameweek 2 opens Split 2, its window a day before the second series: day 2 at 16:45.
    await t.run(async (ctx) => {
      const season = (await ctx.db.query("seasons").first())!;
      const { settings } = season;
      const second = (await ctx.db.query("gameweeks").collect()).find((gameweek) => gameweek.number === 2)!;
      // Split 1 played in full, not a closed test, whose next split would open from launch (#1214).
      const splits = season.splits.map((split) => ({ ...split, closedTest: false }));
      await ctx.db.patch(season._id, { splits, settings: { ...settings, transfers: { ...settings.transfers, reopenDays: 6 } } });
      await ctx.db.patch(second._id, { split: 2 });
      await dropKeptSettings(ctx, season._id);
    });
    for (const stop of stops) expect(await play(t)).toBe(stop);
  });

  test("a sim whose clock was never started says so", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await expect(nowOf(t)).rejects.toThrow("clock isn't started");
  });

  test("the real site's clock is the real time, and nothing moves it", async () => {
    vi.useFakeTimers({ now: kst(5, 9), toFake: ["Date"] });
    try {
      const t = convexTest(schema, modules);
      await t.mutation(internal.world.season.loadSeason, { data: SEASON });
      expect(await nowOf(t)).toBe(kst(5, 9));
      expect(await refusal(nextDay(t))).toEqual({ rule: "notSim" });
      expect(await refusal(t.mutation(clock.startSimClock, { at: 0 }))).toEqual({ rule: "notSim" });
    } finally {
      vi.useRealTimers();
    }
  });

  test("a page reads the sim's moment, and none on the real site or before the sim's clock starts (#1064)", async () => {
    const t = convexTest(schema, modules);
    const moment = () => t.query(api.admin.clock.simMoment, {});
    expect(await moment()).toBeNull();
    vi.stubEnv(SIM_SETTING, "true");
    expect(await moment()).toBeNull();
    await t.mutation(clock.startSimClock, { at: kst(5, 9) });
    expect(await moment()).toBe(kst(5, 9));
  });
});
