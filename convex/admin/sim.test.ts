import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { storeTeam } from "../world/teams.fixture";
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
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { simLoadSteps } from "./simLoad";
import { isFinalSeries } from "../world/series";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";

const sim = api.admin.sim;

/** A moment on a made-up season's day, in KST (UTC+9): day 1 is Wed 13 Jan 2027. */
const kst = (day: number, hour: number) => Date.UTC(2027, 0, 12 + day, hour - 9);

// Gameweek 1's deadline is day 1 at 16:45, gameweek 2's day 3 at 16:45. Day 1 has two series, one of
// two games; day 3 has one series.
const SEASON: SeasonFile = {
  ...LCK_2027,
  settings: { ...LCK_2027.settings, live: { ...LCK_2027.settings.live, replaySeconds: 60 }, settled: LCK_2026_SIM.settings.settled },
  gameweeks: [
    { number: 1, split: 1, deadline: new Date(kst(1, 16)).toISOString(), state: "toCome" },
    { number: 2, split: 1, deadline: new Date(kst(3, 16)).toISOString(), state: "toCome" },
  ],
};
/** The 2026 sim's first gameweek of Split 2, and more runs than `convex-test`'s 100 a wait: a season's. */
const SPLIT_TWO_STARTS = LCK_2026_SIM.gameweeks.find((gameweek) => gameweek.split === 2)!.number;
const MAX_RUNS = 100_000;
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
    const teams: Id<"teams">[] = [await storeTeam(ctx, "T1"), await storeTeam(ctx, "GEN", "Gen.G")];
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
      if (gameNumber === 1) series = await ctx.db.insert("series", { firstGame: game, startedAt, teams, score: [1, 0], endedAt, settledStatsIn: true, waiting: [] });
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

/** The press done and every replay still being read final, as its jobs and last windows would make them. */
async function finishReplays(t: Awaited<ReturnType<typeof setUp>>) {
  await t.run(async (ctx) => {
    const clock = (await ctx.db.query("simClock").unique())!;
    await ctx.db.patch(clock._id, { playing: undefined });
    const moved = new Set((await ctx.db.query("priceMoves").collect()).map((move) => move.gameweek));
    for (const { season, number, deadline } of await ctx.db.query("gameweeks").collect()) {
      if (deadline <= clock.now && !moved.has(number)) await ctx.db.insert("priceMoves", { season, gameweek: number, at: clock.now, moved: null });
    }
    const rows = await ctx.db.query("liveFrames").withIndex("by_state", (q) => q.eq("state", "polling")).collect();
    for (const row of rows) await ctx.db.patch(row._id, { state: "finished" });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.deadline <= clock.now) await ctx.db.patch(gameweek._id, { state: "final" });
  });
}

describe("the admin's Sim page (#398)", () => {
  test("shows the sim's moment, and whether a game is left", async () => {
    const t = await setUp();
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: kst(0, 12), gamesLeft: true, weekLeft: false, playing: false, replaying: 0, start: null });
  });

  test("Next day says the day it played to, its series and the deadline it passed", async () => {
    const t = await setUp();
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: kst(2, 0), series: 2, deadlines: [1] });
    await finishReplays(t);
    expect(await asAdmin(t).mutation(sim.nextDay, await press(t))).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
    await finishReplays(t);
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: kst(4, 0), gamesLeft: false, weekLeft: false, playing: false, replaying: 0, start: null });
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

  test("every press waits until the day's replays are final, and a replay whose feed went down holds nothing up", async () => {
    const t = await setUp();
    await asAdmin(t).mutation(sim.nextDay, await press(t));
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0), playing: true, replaying: 3 });
    await expect(asAdmin(t).mutation(sim.nextDay, await press(t))).rejects.toThrow("Still playing the last press");
    await expect(asAdmin(t).mutation(sim.playToEnd, await press(t))).rejects.toThrow("Still playing the last press");
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").unique())!._id, { playing: undefined }));
    await expect(asAdmin(t).mutation(sim.nextDay, await press(t))).rejects.toThrow("Still replaying 3 of the day's games");
    await expect(asAdmin(t).mutation(sim.weekEnd, await press(t))).rejects.toThrow("Still replaying 3");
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
    expect(await asAdmin(t).mutation(sim.weekEnd, first)).toEqual({ ignored: true });
    expect(await asAdmin(t).mutation(sim.playToEnd, first)).toEqual({ ignored: true });
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0) });
  });

  test("End of week plays the week's series left at once, with no replays, and its points are stored (Craig, 23 Dec 2026)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const t = await setUp();
    expect(await asAdmin(t).mutation(sim.weekEnd, await press(t))).toEqual({ to: kst(2, 0), series: 2, deadlines: [1] });
    expect(await t.run((ctx) => ctx.db.query("liveFrames").collect())).toEqual([]);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: kst(2, 0), gamesLeft: true, weekLeft: false, playing: false });
    const weeks = await t.run((ctx) => ctx.db.query("gameweeks").collect());
    expect(weeks.map((week) => week.state)).toEqual(["final", "toCome"]);
    expect(await asAdmin(t).mutation(sim.weekEnd, await press(t))).toEqual({ to: kst(4, 0), series: 1, deadlines: [2] });
  });

  test("Play to end plays every day left at once, with no replays", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const t = await setUp();
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toEqual({ to: kst(4, 0), series: 3, deadlines: [1, 2] });
    expect(await t.run((ctx) => ctx.db.query("liveFrames").collect())).toEqual([]);
    // Each gameweek has its entries' points stored and turns final (#622, #758), a deadline at a time.
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await asAdmin(t).query(sim.simState, {})).toEqual({ sim: true, now: kst(4, 0), gamesLeft: false, weekLeft: false, playing: false, replaying: 0, start: null });
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.filter((job) => job.name.includes("playWeek")).map((job) => (job.args[0] as { gameweek: number }).gameweek)).toEqual([1, 2]);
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
        for (const game of games.slice(i, i + PER_WRITE)) await ctx.db.insert("gamePages", { game, page: "x".repeat(150_000) });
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
    expect(await refusal(asAdmin(t).mutation(sim.weekEnd, await press(t)))).toEqual({ rule: "notSim" });
    expect(await refusal(asAdmin(t).mutation(sim.playToEnd, await press(t)))).toEqual({ rule: "notSim" });
  });

  test("only a signed-in account the deployment names as admin opens it (#617)", async () => {
    const t = await setUp();
    expect(await asAdmin(t).query(api.admin.alerts.alertList, {})).toEqual([]);
    expect(await refusal(t.mutation(sim.nextDay, await press(t)))).toEqual({ rule: "signedOut" });
    expect(await refusal(signedInAs(t, "manager").mutation(sim.weekEnd, await press(t)))).toEqual({ rule: "notAdmin", account: "manager" });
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
      await ctx.db.patch(w.season, { year: 2025, settings: { ...settings, live: { ...settings.live, replaySeconds: 60 }, settled: LCK_2026_SIM.settings.settled } });
      for (const row of await ctx.db.query("gameweeks").collect()) {
        await ctx.db.patch(row._id, { split: row.number === 1 ? 1 : 2, state: row.number === 1 ? "final" : "toCome", deadline: deadline + (row.number - 2) * 7 * MS_PER_DAY });
      }
    });
    vi.stubEnv(SIM_SETTING, "true");
    await w.t.mutation(internal.admin.clock.startSimClock, { at: deadline - MS_PER_HOUR });
    return { ...w, entry };
  }

  /** Prices every pick only from `fromGameweek`: far off, gameweek 2's fix has none to read and its move throws. */
  const pricesFrom = (t: Awaited<ReturnType<typeof intoSplit2>>["t"], fromGameweek: number) =>
    t.run(async (ctx) => {
      for (const row of await ctx.db.query("prices").collect()) await ctx.db.patch(row._id, { fromGameweek });
    });
  const NEVER = 99;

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
    await pricesFrom(t, NEVER);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.playToEnd, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    expect(await t.run((ctx) => ctx.db.query("entryGameweeks").collect())).toEqual([]);
    expect((await t.run((ctx) => ctx.db.query("alerts").collect())).filter((alert) => alert.kind === "priceMove").map((alert) => alert.message)).toEqual([
      expect.stringContaining("the sim's later moves, points and test managers wait for it"),
    ]);
  });

  test("the press after a failed price move runs it again before it stores any points (#768)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { t, season, entry } = await intoSplit2();
    await pricesFrom(t, NEVER);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.nextDay, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    const points = () => t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).collect());
    expect(await points()).toEqual([]);
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ playing: false });

    await pricesFrom(t, 1);
    await t.run(async (ctx) => {
      // One more game, the day after, that passes no deadline.
      const { pair, gameNumber, patch, lengthSeconds, complete, winner, blue, red } = (await ctx.db.query("games").order("desc").first())!;
      const { now } = (await ctx.db.query("simClock").unique())!;
      await ctx.db.insert("games", { oeId: "day-after", startedAt: now + MS_PER_HOUR, pair, gameNumber, patch, lengthSeconds, complete, winner, blue, red });
    });
    // Play to end, as the copied game has no stats to replay.
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toMatchObject({ deadlines: [] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await weekOf(t, entry, 2))!.savedFor).toBe(2);
    expect(await t.run((ctx) => ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", 2)).collect())).toHaveLength(1);
    expect(await points()).toHaveLength(1);
  });

  test.each([["Next day", sim.nextDay], ["Play to end", sim.playToEnd]])("%s runs a price move that failed at the season's last deadline again, with no game left (#768)", async (_name, pressed) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { t, entry } = await intoSplit2();
    const points = () => t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).collect());
    await pricesFrom(t, NEVER);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.playToEnd, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ gamesLeft: false, weekLeft: true, playing: false });

    await pricesFrom(t, 1);
    const { at } = await press(t);
    expect(await asAdmin(t).mutation(pressed, { competition: "LCK", at })).toEqual({ to: at, series: 0, deadlines: [] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await points()).toHaveLength(1);
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ now: at, weekLeft: false, playing: false });
    // Nothing failed and no game left: a press plays nothing.
    expect(await asAdmin(t).mutation(pressed, { competition: "LCK", at })).toEqual({ to: null, series: 0, deadlines: [] });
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

  test("Play to end makes every series and gameweek final, its solo kills and steals scored, and its test managers checked (DA-075, DA-617, #401)", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const t = convexTest(schema, modules);
      for (const step of simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
      await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: 10 }] });
      await asAdmin(t).mutation(sim.playToEnd, await press(t, SIM_PLAN.league));
      await t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);

      const { now, series, stats, gameweeks, points, figures, checks, transfers, buffPlays, splitTwoTeams, playedWeeks, alerts } = await t.run(async (ctx) => ({
        now: (await ctx.db.query("simClock").unique())!.now,
        series: await ctx.db.query("series").collect(),
        stats: await ctx.db.query("gameStats").collect(),
        gameweeks: await ctx.db.query("gameweeks").collect(),
        points: await ctx.db.query("entryGameweeks").collect(),
        figures: await ctx.db.query("weekFigures").collect(),
        transfers: await ctx.db.query("transfers").collect(),
        buffPlays: await ctx.db.query("buffPlays").collect(),
        // Each manager's Split 2 team, saved for its first gameweek.
        splitTwoTeams: new Set((await ctx.db.query("picks").collect()).filter((row) => row.gameweek === SPLIT_TWO_STARTS).map((row) => row.entry)).size,
        playedWeeks: (await ctx.db.query("testManagerWeeks").collect()).map((row) => row.gameweek),
        alerts: (await ctx.db.query("alerts").collect()).map(({ kind, names }) => ({ kind, names })),
        checks: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name === "admin/seasonCheck:checkGameweek"),
      }));
      expect(series.length).toBe(simGames.filter((g) => g.gameNumber === 1).length);
      expect(series.filter((s) => !isFinalSeries(s, LCK_2026_SIM.settings.settled, now)).map((s) => s.waiting)).toEqual([]);

      // So is every gameweek, by the presses alone, and each manager's row in it (#758).
      expect(gameweeks.filter((gameweek) => gameweek.state !== "final").map((gameweek) => gameweek.number)).toEqual([]);
      expect(points.every((row) => row.state === "final")).toBe(true);

      // And its figures are its managers' stored points', averaged and topped.
      const ofWeek = (gameweek: number) => points.filter((row) => row.gameweek === gameweek).map((row) => row.points);
      expect(figures.map(({ gameweek, managers, average, highest }) => ({ gameweek, managers, average, highest: highest?.points }))).toEqual(
        gameweeks.map(({ number }) => ({ gameweek: number, managers: 10, average: Math.floor(ofWeek(number).reduce((a, b) => a + b, 0) / 10), highest: Math.max(...ofWeek(number)) })),
      );

      // Every player's solo kills and steals are the pages', not 0.
      const fromPages = (field: "soloKills" | "steals") =>
        simGames.reduce((sum, { gameId }) => sum + [...v5Extras(leaguepedia2026Pages().get(leaguepediaGameKey(gameId))).values()].reduce((s, e) => s + e[field], 0), 0);
      expect(stats.every((row) => row.soloKills !== undefined && row.steals !== undefined)).toBe(true);
      for (const field of ["soloKills", "steals"] as const) {
        expect(fromPages(field)).toBeGreaterThan(0);
        expect(stats.reduce((sum, row) => sum + row[field]!, 0)).toBe(fromPages(field));
      }

      // One alert the season through: DK v Gen.G on 1 August 2026 has a game 2 and no game 1, so it scores
      // for nobody (spec/11, Live; #768). No test manager was refused, and no point differs.
      expect(alerts).toEqual([{ kind: "unplacedGame", names: ["LOLTMNT02_444730"] }]);

      // Test managers play every week on the way (#768): transfers past gameweek 1, some with hits, buffs in
      // both splits, and a Split 2 team each. A week is in `playedWeeks` only if made before its deadline.
      expect(new Set(transfers.map((row) => row.gameweek)).size).toBeGreaterThan(gameweeks.length / 2);
      expect(points.some((row) => row.hitPoints > 0)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek > 1 && play.gameweek < SPLIT_TWO_STARTS)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek >= SPLIT_TWO_STARTS)).toBe(true);
      expect(splitTwoTeams).toBe(10);
      expect(playedWeeks).toEqual(gameweeks.map((gameweek) => gameweek.number).filter((number) => number > 1));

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
