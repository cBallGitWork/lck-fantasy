import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { lckOeId } from "../world/teams.fixture";
import { LCK_2027, type SeasonFile } from "../world/season";
import schema from "../schema";
import { refusal } from "../refusal.setup";
import { modules } from "../test.setup";
import { ADMIN_PASSWORD_SETTING } from "./access";
import { SIM_SETTING } from "./clock";
import { MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";
import { leaguepediaGameKey, v5Extras } from "../feeds/leaguepedia";
import { oeGames, type OeRow } from "../feeds/oraclesElixir";
import { SIM_PLAN, simRows } from "../world/simSeason";
import { seriesState } from "../world/series";
import { SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";

const PASSWORD = "admin-password";
const sim = api.admin.sim;

/** A moment on a made-up season's day, in KST (UTC+9): day 1 is Wed 13 Jan 2027. */
const kst = (day: number, hour: number) => Date.UTC(2027, 0, 12 + day, hour - 9);

// Gameweek 1's deadline is day 1 at 16:45, gameweek 2's day 3 at 16:45. Day 1 has two series, one of
// two games; day 3 has one series.
const SEASON: SeasonFile = {
  ...LCK_2027,
  settings: { ...LCK_2027.settings, live: { ...LCK_2027.settings.live, replaySeconds: 60 } },
  gameweeks: [
    { number: 1, split: 1, deadline: new Date(kst(1, 16)).toISOString(), state: "toCome" },
    { number: 2, split: 1, deadline: new Date(kst(3, 16)).toISOString(), state: "toCome" },
  ],
};
const GAMES = [
  { startedAt: kst(1, 17), gameNumber: 1 },
  { startedAt: kst(1, 18), gameNumber: 2 },
  { startedAt: kst(1, 20), gameNumber: 1 },
  { startedAt: kst(3, 17), gameNumber: 1 },
];

afterEach(() => vi.unstubAllEnvs());

async function setUp({ startClock = true } = {}) {
  vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
  vi.stubEnv(SIM_SETTING, "true");
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data: SEASON });
  await t.run(async (ctx) => {
    const teams: Id<"teams">[] = [await ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }), await ctx.db.insert("teams", { name: "Gen.G", oeId: lckOeId("GEN") })];
    const line = (team: Id<"teams">, won: boolean) => ({ team, won, firstTower: won, drakes: 0, barons: 0, elders: 0, raw: {} });
    for (const [i, { startedAt, gameNumber }] of GAMES.entries()) {
      await ctx.db.insert("games", {
        oeId: `game-${i}`,
        pair: teams.join("|"),
        gameNumber,
        startedAt,
        patch: "27.1",
        lengthSeconds: MS_PER_HOUR / MS_PER_SECOND,
        complete: true,
        winner: teams[0]!,
        blue: line(teams[0]!, true),
        red: line(teams[1]!, false),
      });
    }
  });
  if (startClock) await t.mutation(internal.admin.clock.startSimClock, { at: kst(0, 12) });
  return t;
}

const press = { password: PASSWORD, competition: "LCK" };

/** Every replay still being read turns final, as its last window would make it. */
async function finishReplays(t: Awaited<ReturnType<typeof setUp>>) {
  await t.run(async (ctx) => {
    const rows = await ctx.db.query("liveFrames").withIndex("by_state", (q) => q.eq("state", "polling")).collect();
    for (const row of rows) await ctx.db.patch(row._id, { state: "finished" });
  });
}

describe("the admin's Sim page (#398)", () => {
  test("shows the sim's moment, and whether a game is left", async () => {
    const t = await setUp();
    expect(await t.query(sim.simState, { password: PASSWORD })).toEqual({ sim: true, now: kst(0, 12), gamesLeft: true, replaying: 0 });
  });

  test("Next day says the day it played to, its series and the deadline it passed", async () => {
    const t = await setUp();
    expect(await t.mutation(sim.nextDay, press)).toEqual({ to: kst(2, 0), series: 2, deadlines: [1] });
    await finishReplays(t);
    expect(await t.mutation(sim.nextDay, press)).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
    await finishReplays(t);
    expect(await t.query(sim.simState, { password: PASSWORD })).toEqual({ sim: true, now: kst(4, 0), gamesLeft: false, replaying: 0 });
    expect(await t.mutation(sim.nextDay, press)).toEqual({ to: null, series: 0, deadlines: [] });
  });

  test("Next day replays the day's games one after another, a minute apart", async () => {
    const t = await setUp();
    await t.mutation(sim.nextDay, press);
    const watched = await t.run((ctx) => ctx.db.query("liveFrames").collect());
    expect(watched.map((row) => [row.esportsGameId, row.state])).toEqual([["game-0", "polling"], ["game-1", "polling"], ["game-2", "polling"]]);
    const reads = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    const at = reads.filter((job) => job.name.includes("readLiveGame")).map((job) => job.scheduledTime - reads[0]!.scheduledTime);
    expect(at.map((ms) => Math.round(ms / 1000))).toEqual([0, 60, 120]);
  });

  test("both presses wait until the day's replays are final, and a replay whose feed went down holds nothing up", async () => {
    const t = await setUp();
    await t.mutation(sim.nextDay, press);
    expect(await t.query(sim.simState, { password: PASSWORD })).toMatchObject({ now: kst(2, 0), replaying: 3 });
    await expect(t.mutation(sim.nextDay, press)).rejects.toThrow("Still replaying 3 of the day's games");
    await expect(t.mutation(sim.playToEnd, press)).rejects.toThrow("Still replaying 3");
    await t.run(async (ctx) => {
      const [first, second] = await ctx.db.query("liveFrames").collect();
      await ctx.db.patch(first!._id, { state: "finished" });
      await ctx.db.patch(second!._id, { state: "down" });
    });
    expect(await t.query(sim.simState, { password: PASSWORD })).toMatchObject({ replaying: 1 });
    await expect(t.mutation(sim.nextDay, press)).rejects.toThrow("Still replaying 1 of the day's games");
    await finishReplays(t);
    expect(await t.query(sim.simState, { password: PASSWORD })).toMatchObject({ now: kst(2, 0), replaying: 0 });
    expect(await t.mutation(sim.nextDay, press)).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
  });

  test("Play to end plays every day left at once, with no replays", async () => {
    const t = await setUp();
    expect(await t.mutation(sim.playToEnd, press)).toEqual({ to: kst(4, 0), series: 3, deadlines: [1, 2] });
    expect(await t.run((ctx) => ctx.db.query("liveFrames").collect())).toEqual([]);
    // Each gameweek it played games in has its entries' points stored (#622).
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.filter((job) => job.name.includes("storeGameweekPoints")).map((job) => (job.args[0] as { gameweek: number }).gameweek)).toEqual([1, 2]);
  });

  test("a sim whose clock isn't started says so", async () => {
    const t = await setUp({ startClock: false });
    expect(await t.query(sim.simState, { password: PASSWORD })).toEqual({ sim: true, now: null });
  });

  test("the real site says it isn't the sim, and refuses a press", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: SEASON });
    expect(await t.query(sim.simState, { password: PASSWORD })).toEqual({ sim: false });
    await expect(t.mutation(sim.nextDay, press)).rejects.toThrow("only the sim");
  });

  test("only the admin password opens it, and none works where no password is set", async () => {
    const t = await setUp();
    expect(await refusal(t.mutation(sim.nextDay, { ...press, password: "guess" }))).toEqual({ rule: "wrongPassword" });
    expect(await refusal(t.query(api.admin.alerts.alertList, { password: "guess" }))).toEqual({ rule: "wrongPassword" });
    expect(await t.query(api.admin.alerts.alertList, { password: PASSWORD })).toEqual([]);
    vi.stubEnv(ADMIN_PASSWORD_SETTING, "");
    expect(await refusal(t.query(sim.simState, { password: "" }))).toEqual({ rule: "noPasswordSet" });
  });
});

describe("the 2026 sim on its snapshot (#577)", () => {
  const simGames = oeGames(simRows(SIM_PLAN, OE_2026_ROWS), SIM_PLAN.league);

  test("the snapshot holds Leaguepedia's page for every game in Oracle's Elixir's rows (DA-090)", () => {
    const keys = oeGames(OE_2026_ROWS, SIM_PLAN.league).map((game) => leaguepediaGameKey(game.gameId));
    expect([...leaguepedia2026Pages().keys()].sort()).toEqual(keys.sort());
  });

  test("Play to end makes every series final, its solo kills and steals scored (DA-075, DA-617)", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.simSeason.loadSimSeason, {});
    const days = new Map<string, OeRow[]>();
    for (const row of simRows(SIM_PLAN, OE_2026_ROWS)) {
      const day = row.date!.slice(0, 10);
      days.set(day, [...(days.get(day) ?? []), row]);
    }
    for (const rows of days.values()) await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: SIM_PLAN.league });
    for (const { gameId } of simGames) {
      const key = leaguepediaGameKey(gameId);
      await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key, payload: leaguepedia2026Pages().get(key) });
    }
    await t.mutation(internal.admin.clock.startSimClock, { at: Math.min(...simGames.map((g) => g.startedAt)) - 1 });
    await t.mutation(sim.playToEnd, { password: PASSWORD, competition: SIM_PLAN.league });

    const { now, series, stats } = await t.run(async (ctx) => ({
      now: (await ctx.db.query("simClock").unique())!.now,
      series: await ctx.db.query("series").collect(),
      stats: await ctx.db.query("gameStats").collect(),
    }));
    expect(series.length).toBe(simGames.filter((g) => g.gameNumber === 1).length);
    expect(series.filter((s) => seriesState(s.endedAt, s.settledStatsIn, now, SPEC_FINAL_AFTER_MS) !== "final").map((s) => s.waiting)).toEqual([]);

    // Every player's solo kills and steals are the pages', not 0.
    const fromPages = (field: "soloKills" | "steals") =>
      simGames.reduce((sum, { gameId }) => sum + [...v5Extras(leaguepedia2026Pages().get(leaguepediaGameKey(gameId))).values()].reduce((s, e) => s + e[field], 0), 0);
    expect(stats.every((row) => row.soloKills !== undefined && row.steals !== undefined)).toBe(true);
    for (const field of ["soloKills", "steals"] as const) {
      expect(fromPages(field)).toBeGreaterThan(0);
      expect(stats.reduce((sum, row) => sum + row[field]!, 0)).toBe(fromPages(field));
    }
  }, 300_000);
});
