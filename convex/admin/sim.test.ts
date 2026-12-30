import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { gameByOeId } from "../feeds/load";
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
import { fullStrengthLine } from "../squads/squads.fixture";
import { weekOf } from "../squads/weekStore.setup";
import { leaguepediaGameKey, v5Extras } from "../feeds/leaguepedia";
import { oeGames } from "../feeds/oraclesElixir";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { simLoadSteps } from "./simLoad";
import { REMADE_ID } from "./simTrouble";
import { LIMITLESS } from "../world/season.fixture";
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

/** Every stored player's stats but game `oeId`'s. */
async function statsBut(ctx: QueryCtx, oeId: string) {
  const left = await gameByOeId(ctx, oeId);
  return (await ctx.db.query("gameStats").collect()).filter((row) => row.game !== left?._id);
}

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
    const line = (team: Id<"teams">, won: boolean) => ({ team, won, firstTower: won, drakes: 0, barons: 0, elders: 0 });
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

describe("a press past gameweek 2's deadline", () => {
  /** BRION v DRX as gameweek 2, an hour after its deadline and in `split`, and one manager with BRO_SQUAD
   *  saved for gameweek 1, in Split 1. The clock is just before the deadline. */
  async function intoWeek2(split: 1 | 2) {
    const w = await pointsWorld();
    const entry = await w.entry("Ace", BRO_SQUAD);
    const deadline = OE_GAME_1.startedAt - MS_PER_HOUR;
    await w.t.run(async (ctx) => {
      const { settings } = (await ctx.db.get(w.season))!;
      // The fixture's games are 2025's, and a replay reads the season of its game's year.
      await ctx.db.patch(w.season, { year: 2025, priceLines: [fullStrengthLine(1)], settings: { ...settings, live: { ...settings.live, replaySeconds: 60 }, settled: LCK_2026_SIM.settings.settled } });
      for (const row of await ctx.db.query("gameweeks").collect()) {
        await ctx.db.patch(row._id, { split: row.number === 1 ? 1 : split, state: row.number === 1 ? "final" : "toCome", deadline: deadline + (row.number - 2) * 7 * MS_PER_DAY });
      }
    });
    vi.stubEnv(SIM_SETTING, "true");
    await w.t.mutation(internal.admin.clock.startSimClock, { at: deadline - MS_PER_HOUR });
    return { ...w, entry };
  }

  /** The season's price line for Split 1 taken away, so gameweek 2's move throws, or put back. */
  const priceLine = ({ t, season }: Awaited<ReturnType<typeof intoWeek2>>, held: boolean) =>
    t.run((ctx) => ctx.db.patch(season, { priceLines: held ? [fullStrengthLine(1)] : [] }));

  test.each([["Next day", sim.nextDay], ["Play to end", sim.playToEnd]])("%s into Split 2 scores zero for a manager with no team saved for it (spec/03)", async (_name, pressed) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { t, entry } = await intoWeek2(2);
    expect(await asAdmin(t).mutation(pressed, await press(t))).toMatchObject({ deadlines: [2] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await weekOf(t, entry, 2)).toBeNull();
    const row = await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).unique());
    // BRO_SQUAD, had it stood, scores 48.
    expect(row).toMatchObject({ points: 0, teamValue: 0 });
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ playing: false });
  });

  test("a price move that fails holds the points back, and its alert says so", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const w = await intoWeek2(1);
    const { t } = w;
    await priceLine(w, false);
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
    const w = await intoWeek2(1);
    const { t, season, entry } = w;
    await priceLine(w, false);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.nextDay, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    const points = () => t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).collect());
    expect(await points()).toEqual([]);
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ playing: false });

    await priceLine(w, true);
    await t.run(async (ctx) => {
      // One more game, the day after, that passes no deadline.
      const { pair, gameNumber, patch, lengthSeconds, complete, winner, blue, red } = (await ctx.db.query("games").order("desc").first())!;
      const { now } = (await ctx.db.query("simClock").unique())!;
      await ctx.db.insert("games", { oeId: "day-after", startedAt: now + MS_PER_HOUR, pair, gameNumber, patch, lengthSeconds, complete, winner, blue, red });
    });
    // Play to end, as the copied game has no stats to replay.
    expect(await asAdmin(t).mutation(sim.playToEnd, await press(t))).toMatchObject({ deadlines: [] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await t.run((ctx) => ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", 2)).collect())).toHaveLength(1);
    expect(await points()).toHaveLength(1);
  });

  test.each([["Next day", sim.nextDay], ["Play to end", sim.playToEnd]])("%s runs a price move that failed at the season's last deadline again, with no game left (#768)", async (_name, pressed) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const w = await intoWeek2(1);
    const { t, entry } = w;
    const points = () => t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).collect());
    await priceLine(w, false);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await asAdmin(t).mutation(sim.playToEnd, await press(t));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    logged.mockRestore();
    expect(await asAdmin(t).query(sim.simState, {})).toMatchObject({ gamesLeft: false, weekLeft: true, playing: false });

    await priceLine(w, true);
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
      // The keys wait for the test managers' private leagues.
      await t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);
      await asAdmin(t).mutation(sim.playToEnd, await press(t, SIM_PLAN.league));
      await t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);

      const { now, series, stats, gameweeks, points, figures, checks, transfers, buffPlays, splitTwoTeams, limitlessWeeks, playedWeeks, alerts, unthrown } = await t.run(async (ctx) => ({
        now: (await ctx.db.query("simClock").unique())!.now,
        series: await ctx.db.query("series").collect(),
        // A game in a series: the feed trouble's remade game has no Leaguepedia page.
        stats: await statsBut(ctx, `${SIM_PLAN.feedTrouble.remade.game}${REMADE_ID}`),
        gameweeks: await ctx.db.query("gameweeks").collect(),
        points: await ctx.db.query("entryGameweeks").collect(),
        figures: await ctx.db.query("weekFigures").collect(),
        transfers: await ctx.db.query("transfers").collect(),
        buffPlays: await ctx.db.query("buffPlays").collect(),
        // Each manager's Split 2 team, saved for its first gameweek.
        splitTwoTeams: new Set((await ctx.db.query("picks").collect()).filter((row) => row.gameweek === SPLIT_TWO_STARTS).map((row) => row.entry)).size,
        limitlessWeeks: (await ctx.db.query("limitlessPicks").collect()).filter((row) => row.slot === "coach").map((row) => `${row.entry} ${row.gameweek}`),
        playedWeeks: (await ctx.db.query("testManagerWeeks").collect()).map((row) => row.gameweek),
        alerts: (await ctx.db.query("alerts").collect()).map(({ kind, names }) => ({ kind, names })),
        checks: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name === "admin/seasonCheck:checkGameweek"),
        unthrown: (await ctx.db.query("simTroubles").collect()).filter((one) => one.at !== undefined && one.thrown !== true).map((one) => one.label),
      }));
      expect(series.length).toBe(simGames.filter((g) => g.gameNumber === 1).length);
      expect(series.filter((s) => !isFinalSeries({ ...s, listed: null }, LCK_2026_SIM.settings.settled, now)).map((s) => s.waiting)).toEqual([]);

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

      // Two alerts the season through, each a game that scores for nobody (spec/11, Live): the feed trouble's
      // remade game (simTrouble.ts), and DK v Gen.G on 1 August 2026's game 2, with no game 1 (#768). Play to
      // end replays nothing, so no feed drops. No test manager was refused, and no point differs.
      expect(alerts).toEqual([
        { kind: "unplacedGame", names: [`${SIM_PLAN.feedTrouble.remade.game}${REMADE_ID}`] },
        { kind: "unplacedGame", names: ["LOLTMNT02_444730"] },
      ]);

      // Test managers play every week on the way (#768): transfers past gameweek 1, some with hits, buffs in
      // both splits, and a Split 2 team each. A week is in `playedWeeks` only if made before its deadline.
      expect(new Set(transfers.map((row) => row.gameweek)).size).toBeGreaterThan(gameweeks.length / 2);
      expect(points.some((row) => row.hitPoints > 0)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek > 1 && play.gameweek < SPLIT_TWO_STARTS)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek >= SPLIT_TWO_STARTS)).toBe(true);
      expect(splitTwoTeams).toBe(10);
      // Limitless in both splits, each with a squad of its own that week and transfers that moved no money.
      const limitless = buffPlays.filter((play) => play.buff === LIMITLESS.name);
      expect(limitless.some((play) => play.gameweek < SPLIT_TWO_STARTS) && limitless.some((play) => play.gameweek >= SPLIT_TWO_STARTS)).toBe(true);
      expect(limitlessWeeks.sort()).toEqual(limitless.map((play) => `${play.entry} ${play.gameweek}`).sort());
      expect(new Set(transfers.filter((row) => row.limitless).map((row) => `${row.entry} ${row.gameweek}`))).toEqual(new Set(limitlessWeeks));
      expect(playedWeeks).toEqual(gameweeks.map((gameweek) => gameweek.number).filter((number) => number > 1));
      // Play to end throws the feed trouble too, a player move waiting for its step's price moves (simTrouble.ts).
      expect(unthrown).toEqual([]);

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
