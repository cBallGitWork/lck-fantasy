import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { lckOeId } from "../world/teams.fixture";
import { LCK_2027, type SeasonFile } from "../world/season";
import schema from "../schema";
import { refusal } from "../refusal.setup";
import { modules, signedInAs } from "../test.setup";
import { ADMINS_SETTING } from "./access";
import { ADMIN, asAdmin } from "./access.setup";
import { SIM_SETTING } from "./clock";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { BRO_SQUAD, world as pointsWorld } from "../gameweeks/pointsStore.fixture";
import { allPicks } from "../squads/squad";
import { weekOf } from "../squads/weekStore.setup";
import { leaguepediaGameKey, v5Extras } from "../feeds/leaguepedia";
import { oeGames } from "../feeds/oraclesElixir";
import { SIM_PLAN, simRows } from "../world/simSeason";
import { simLoadSteps } from "./simLoad";
import { seriesState } from "../world/series";
import { SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";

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

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** The sim before its season, its made-up `games` stored, each in its series as a load would put it. */
async function setUp({ startClock = true, games = GAMES } = {}) {
  vi.stubEnv(SIM_SETTING, "true");
  const t = convexTest({ schema, modules, transactionLimits: true });
  await t.mutation(internal.world.season.loadSeason, { data: SEASON });
  await t.run(async (ctx) => {
    const teams: Id<"teams">[] = [await ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }), await ctx.db.insert("teams", { name: "Gen.G", oeId: lckOeId("GEN") })];
    const line = (team: Id<"teams">, won: boolean) => ({ team, won, firstTower: won, drakes: 0, barons: 0, elders: 0, raw: {} });
    let series: Id<"series">;
    for (const [i, { startedAt, gameNumber }] of games.entries()) {
      const game = await ctx.db.insert("games", {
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
      const endedAt = startedAt + MS_PER_HOUR;
      if (gameNumber === 1) series = await ctx.db.insert("series", { firstGame: game, teams, score: [1, 0], endedAt, settledStatsIn: true, waiting: [] });
      else await ctx.db.patch(series!, { endedAt });
      await ctx.db.patch(game, { series: series! });
    }
  });
  if (startClock) await t.mutation(internal.admin.clock.startSimClock, { at: kst(0, 12) });
  return t;
}

/** A press from the sim's moment as the page shows it now: 0 when its clock isn't started. */
async function press(t: ReturnType<typeof convexTest>, competition = "LCK") {
  const clock = await t.run((ctx) => ctx.db.query("simClock").unique());
  return { competition, at: clock?.now ?? 0 };
}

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
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: kst(0, 12), gamesLeft: true, replaying: 0 });
  });

  test("Next day says the day it played to, its series and the deadline it passed", async () => {
    const t = await setUp();
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: kst(2, 0), series: 2, deadlines: [1] });
    await finishReplays(t);
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
    await finishReplays(t);
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: kst(4, 0), gamesLeft: false, replaying: 0 });
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: null, series: 0, deadlines: [] });
  });

  test("Next day replays the day's games one after another, a minute apart", async () => {
    const t = await setUp();
    await asAdmin(t).mutation(sim.nextDay, await press(t));
    const watched = await t.run((ctx) => ctx.db.query("liveFrames").collect());
    expect(watched.map((row) => [row.esportsGameId, row.state])).toEqual([["game-0", "polling"], ["game-1", "polling"], ["game-2", "polling"]]);
    const reads = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    const at = reads.filter((job) => job.name.includes("readLiveGame")).map((job) => job.scheduledTime - reads[0]!.scheduledTime);
    expect(at.map((ms) => Math.round(ms / 1000))).toEqual([0, 60, 120]);
  });

  test("both presses wait until the day's replays are final, and a replay whose feed went down holds nothing up", async () => {
    const t = await setUp();
    await asAdmin(t).mutation(sim.nextDay, await press(t));
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0), replaying: 3 });
    await expect(asAdmin(t).mutation(sim.nextDay, await press(t))).rejects.toThrow("Still replaying 3 of the day's games");
    await expect(asAdmin(t).mutation(sim.playToEnd, await press(t))).rejects.toThrow("Still replaying 3");
    await t.run(async (ctx) => {
      const [first, second] = await ctx.db.query("liveFrames").collect();
      await ctx.db.patch(first!._id, { state: "finished" });
      await ctx.db.patch(second!._id, { state: "down" });
    });
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ replaying: 1 });
    await expect(asAdmin(t).mutation(sim.nextDay, await press(t))).rejects.toThrow("Still replaying 1 of the day's games");
    await finishReplays(t);
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0), replaying: 0 });
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
  });

  // spec/15-beta-testing.md:101: "Two presses of Next day at once play one day: the second is ignored".
  test("two presses from the same moment play one day: the second is ignored (DA-073)", async () => {
    const t = await setUp();
    const first = await press(t);
    expect(await asAdmin(t).mutation(sim.nextDay, first)).toEqual({ to: kst(2, 0), series: 2, deadlines: [1] });
    await finishReplays(t);
    expect(await asAdmin(t).mutation(sim.nextDay, first)).toEqual({ ignored: true });
    expect(await asAdmin(t).mutation(sim.playToEnd, first)).toEqual({ ignored: true });
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0) });
  });

  test("Play to end plays every day left at once, with no replays", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const t = await setUp();
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toEqual({ to: kst(4, 0), series: 3, deadlines: [1, 2] });
    expect(await t.run((ctx) => ctx.db.query("liveFrames").collect())).toEqual([]);
    // Each gameweek it played games in has its entries' points stored (#622), once the last price move is.
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.filter((job) => job.name.includes("storeGameweekPoints")).map((job) => (job.args[0] as { gameweek: number }).gameweek)).toEqual([1, 2]);
  });

  test("Play to end from the middle of a series doesn't count that series again", async () => {
    const t = await setUp({ startClock: false });
    /** Between day 1's first series' two games, at 17:00 and 18:00. */
    await t.mutation(internal.admin.clock.startSimClock, { at: kst(1, 17) + MS_PER_HOUR / 2 });
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toEqual({ to: kst(4, 0), series: 2, deadlines: [2] });
  });

  test("Play to end from the season's start stays inside Convex's read limit", async () => {
    // The jobs a press books stay unrun: only the press is measured.
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const DAYS = 120;
    const t = await setUp({ games: Array.from({ length: DAYS }, (_, i) => ({ startedAt: kst(1 + i, 17), gameNumber: 1 })) });
    // Each game's Leaguepedia page, about 150 KB as 2026's were: together more than one press may
    // read. Stored a few at a time, as one write is limited too.
    const games = await t.run(async (ctx) => (await ctx.db.query("games").collect()).map((game) => game._id));
    const PER_WRITE = 40;
    for (let i = 0; i < DAYS; i += PER_WRITE) {
      await t.run(async (ctx) => {
        for (const game of games.slice(i, i + PER_WRITE)) await ctx.db.patch(game, { matchData: "x".repeat(150_000) });
      });
    }
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toEqual({ to: kst(1 + DAYS, 0), series: DAYS, deadlines: [1, 2] });
  });

  test("a sim whose clock isn't started says so", async () => {
    const t = await setUp({ startClock: false });
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: null });
  });

  test("the real site says it isn't the sim, and refuses a press", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: SEASON });
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: false });
    // Next day and Play to end move a live season's clock: refused on any deployment not marked as the sim (#617).
    expect(await refusal(asAdmin(t).mutation(sim.nextDay, await press(t)))).toEqual({ rule: "notSim" });
    expect(await refusal(asAdmin(t).mutation(sim.playToEnd, await press(t)))).toEqual({ rule: "notSim" });
  });

  test("only a signed-in account the deployment names as admin opens it (#617)", async () => {
    const t = await setUp();
    expect(await asAdmin(t).query(api.admin.alerts.alertList, {})).toEqual([]);
    expect(await refusal(t.mutation(sim.nextDay, await press(t)))).toEqual({ rule: "signedOut" });
    expect(await refusal(signedInAs(t, "manager").mutation(sim.playToEnd, await press(t)))).toEqual({ rule: "notAdmin", account: "manager" });
    expect(await refusal(signedInAs(t, "manager").query(api.admin.alerts.alertList, {}))).toEqual({ rule: "notAdmin", account: "manager" });
    vi.stubEnv(ADMINS_SETTING, ` manager , ${ADMIN} `);
    expect(await signedInAs(t, "manager").query(sim.simState, {})).toMatchObject({ sim: true });
    vi.stubEnv(ADMINS_SETTING, "");
    expect(await refusal(signedInAs(t, ADMIN).query(sim.simState, {}))).toEqual({ rule: "noAdminsSet" });
  });
});

describe("a press into Split 2 (spec/03, Between the splits)", () => {
  /** BRION v DRX as Split 2's first gameweek, 2, an hour after its deadline, and one manager who saved
   *  no team for it: BRO_SQUAD, six from BRION, is far over the cap. The clock is just before the deadline. */
  async function intoSplit2() {
    const w = await pointsWorld();
    const entry = await w.entry("Ace", BRO_SQUAD);
    const deadline = OE_GAME_1.startedAt - MS_PER_HOUR;
    await w.t.run(async (ctx) => {
      const { settings } = (await ctx.db.get(w.season))!;
      // The fixture's games are 2025's, and a replay reads the season of its game's year.
      await ctx.db.patch(w.season, { year: 2025, settings: { ...settings, live: { ...settings.live, replaySeconds: 60 } } });
      for (const row of await ctx.db.query("gameweeks").collect()) {
        await ctx.db.patch(row._id, { split: row.number === 1 ? 1 : 2, deadline: deadline + (row.number - 2) * 7 * MS_PER_DAY });
      }
    });
    vi.stubEnv(SIM_SETTING, "true");
    await w.t.mutation(internal.admin.clock.startSimClock, { at: deadline - MS_PER_HOUR });
    return { ...w, entry };
  }

  test.each([["Next day", sim.nextDay], ["Play to end", sim.playToEnd]])("%s scores the week on the team Flol fixed, not the one kept", async (_name, pressed) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { t, season, entry } = await intoSplit2();
    const rowOf = () => t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).unique());
    expect(await asAdmin(t).mutation(pressed, await press(t))).toMatchObject({ deadlines: [2] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const fixed = (await weekOf(t, entry, 2))!;
    expect(fixed.savedFor).toBe(2);
    expect(allPicks(fixed.squad).filter((pick) => pick.teamId === "BRO")).toHaveLength(2);
    const scored = (await rowOf())!;
    // Scored again now the team is fixed, nothing changes; BRO_SQUAD unfixed scores 48.
    await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 2, cursor: null });
    expect(scored).toEqual(await rowOf());
    expect(scored.points).not.toBe(48);
  });

  test("a price move that fails holds the points back, and its alert says so", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { t } = await intoSplit2();
    // Its run is stored twice, so reading it throws.
    await t.run(async (ctx) => {
      const season = (await ctx.db.query("seasons").first())!._id;
      for (let i = 0; i < 2; i++) await ctx.db.insert("priceMoves", { season, gameweek: 2, at: 0, moved: null });
    });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.playToEnd, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    expect(await t.run((ctx) => ctx.db.query("entryGameweeks").collect())).toEqual([]);
    expect((await t.run((ctx) => ctx.db.query("alerts").collect())).filter((alert) => alert.kind === "priceMove").map((alert) => alert.message)).toEqual([
      expect.stringContaining("the sim's later moves, points and test managers wait for it"),
    ]);
  });
});

describe("the 2026 sim on its snapshot (#577)", () => {
  const simGames = oeGames(simRows(SIM_PLAN, OE_2026_ROWS), SIM_PLAN.league);

  test("the snapshot holds Leaguepedia's page for every game in Oracle's Elixir's rows (DA-090)", () => {
    const keys = oeGames(OE_2026_ROWS, SIM_PLAN.league).map((game) => leaguepediaGameKey(game.gameId));
    expect([...leaguepedia2026Pages().keys()].sort()).toEqual(keys.sort());
  });

  test("the load refuses a snapshot missing a game's Leaguepedia page", () => {
    const pages = new Map(leaguepedia2026Pages());
    const missing = leaguepediaGameKey(simGames[0]!.gameId);
    pages.delete(missing);
    expect(() => simLoadSteps(OE_2026_ROWS, pages)).toThrow(`No Leaguepedia page ${missing} in the snapshot.`);
  });

  test("Play to end makes every series final, its solo kills and steals scored, and its test managers checked (DA-075, DA-617, #401)", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const t = convexTest(schema, modules);
      for (const step of simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
      await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: 10 }] });
      await asAdmin(t).mutation(sim.playToEnd, await press(t, SIM_PLAN.league));
      await t.finishAllScheduledFunctions(vi.runAllTimers);

      const { now, series, stats, gameweeks, points, checks } = await t.run(async (ctx) => ({
        now: (await ctx.db.query("simClock").unique())!.now,
        series: await ctx.db.query("series").collect(),
        stats: await ctx.db.query("gameStats").collect(),
        gameweeks: await ctx.db.query("gameweeks").collect(),
        points: await ctx.db.query("entryGameweeks").collect(),
        checks: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name === "admin/seasonCheck:checkGameweek"),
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

      // Each gameweek's stored points are checked against the backtest's, with no mismatch, and the
      // report runs on the sim's season (spec/10, The road to launch, step 1).
      expect(points).toHaveLength(10 * gameweeks.length);
      expect(points.some((row) => row.points > 0)).toBe(true);
      expect(checks.every((job) => job.state.kind === "success")).toBe(true);
      expect(new Set(checks.map((job) => (job.args[0] as { gameweek: number }).gameweek)).size).toBe(gameweeks.length);
      const report = await asAdmin(t).query(api.admin.seasonReport.seasonReport, { competition: SIM_PLAN.league });
      expect(report).toMatchObject({ season: `${SIM_PLAN.league} ${SIM_PLAN.year}`, mismatches: 0, openAlerts: { pointsMismatch: 0 } });
      expect(report.prices.roles.every((role) => role.start !== null && role.end !== null)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  }, 600_000);
});
