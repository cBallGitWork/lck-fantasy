// The one wipe (#742, #768) and the Sim page's Start and Wipe, on seasons loaded and played as they are for real.
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import lecSeason from "../../data/lec/season-2027.json";
import lecTeams from "../../data/lec/teams.json";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { api, internal } from "../_generated/api";
import { gameweekOf } from "../gameweeks/gameweek";
import { refusal } from "../refusal.setup";
import schema from "../schema";
import { lastTeam, startLimitless } from "../squads/storedWeek";
import { modules, signedInAs } from "../test.setup";
import { requireSeason, type SeasonFile } from "../world/season";
import { LCK_2026_SIM, SIM_PLAN } from "../world/simSeason";
import { asAdmin } from "./access.setup";
import { runStart, SIM_SETTING } from "./clock";
import { simLoadSteps } from "./simLoad";
import { add, LCK, world, YEAR } from "./testManagerStore.setup";

type World = ReturnType<typeof convexTest>;
type Table = keyof typeof schema.tables;

/** What one Convex mutation may write: `convex-test` alone would allow twice as much. */
const WRITE_LIMIT_BYTES = 8 * 1024 * 1024;
/** Wiping books more than `convex-test`'s 100 runs a wait. */
const MAX_RUNS = 100_000;
const sim = api.admin.sim;

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-23T12:00:00Z"), toFake: ["Date", "setTimeout"] }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const finish = (t: World) => t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);

/** How many rows each table holds, those with none left out. */
const held = (t: World) =>
  t.run(async (ctx) => {
    const counts = await Promise.all((Object.keys(schema.tables) as Table[]).map(async (table) => [table, (await ctx.db.query(table).collect()).length] as const));
    return Object.fromEntries(counts.filter(([, rows]) => rows > 0));
  });

const failedJobs = (t: World) =>
  t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.state.kind === "failed").map((job) => job.name));

describe("wiping January's test on the live site (#742)", () => {
  const wipe = async (t: World, competition: string) => {
    await t.mutation(internal.admin.wipe.wipeSeason, { competition, year: YEAR });
    await finish(t);
  };

  /** Test managers in both regions, one of them made real, with a private league and a row of every kind a season stores. */
  async function january() {
    const t = await world();
    await t.run(async (ctx) => {
      for (const { name, oeId } of lecTeams.teams) await ctx.db.insert("teams", { name, oeId });
    });
    await t.mutation(internal.world.season.loadSeason, { data: lecSeason as SeasonFile });
    await add(t, 30, [LCK, "LEC"]);
    await finish(t);
    const real = await t.run(async (ctx) => {
      const [maker, member, removed] = await ctx.db.query("managers").collect();
      await ctx.db.patch(maker!._id, { testStyle: undefined });
      return { maker: maker!, member: member!, removed: removed! };
    });
    const at = { competition: LCK, year: YEAR };
    const asMaker = signedInAs(t, real.maker.account);
    const { league, code } = await asMaker.mutation(api.leagues.page.createLeague, { ...at, name: "January", startGameweek: 1 });
    for (const { account } of [real.member, real.removed]) await signedInAs(t, account).mutation(api.leagues.page.joinLeague, { ...at, code });
    await t.run(async (ctx) => {
      const { season, _id: entry } = (await ctx.db.query("entries").collect()).find((row) => row.manager === real.maker._id)!;
      await ctx.db.insert("leagueRemovals", { league, entry });
      await ctx.db.insert("entryGameweeks", { season, entry, gameweek: 1, points: 50, hitPoints: 0, state: "final" });
      await ctx.db.patch((await gameweekOf(ctx, season, 1))._id, { pointsIn: true });
      await ctx.db.insert("deadlineTiers", { season, gameweek: 1, entry, tier: "unranked" });
      await ctx.db.insert("tierPicks", { season, gameweek: 1, rows: [] });
      await ctx.db.insert("weekFigures", { season, gameweek: 1, managers: 1, average: 50, captain: 0, highest: { entry, points: 50 }, picks: [] });
      await ctx.db.insert("weekStats", { season, gameweek: 1, managers: 1, picks: [] });
      const teams = (await ctx.db.query("teams").take(2)).map((team) => team._id);
      const series = await ctx.db.insert("series", { teams, score: [2, 0], endedAt: 0, settledStatsIn: true, waiting: [] });
      await ctx.db.insert("seriesPoints", { season, gameweek: 1, key: "player:Faker", series, startedAt: 0, opponent: "GEN", started: true, champions: ["Azir"], points: 9 });
      await ctx.db.insert("testManagerWeeks", { season, gameweek: 1 });
      await ctx.db.insert("priceMoves", { season, gameweek: 1, at: 0, moved: null });
      await ctx.db.insert("buffPlays", { entry, gameweek: 1, buff: "Remake" });
      await startLimitless(ctx, entry, 1, (await lastTeam(ctx, entry, 1))!);
      const faker = { team: "T1", role: "mid", handle: "Faker" } as const;
      await ctx.db.insert("capFixes", { entry, gameweek: 1, out: faker, in: faker, outPrice: 9, inPrice: 9, outBuyPrice: 9 });
      await ctx.db.insert("seasonFinishes", { season, entry, manager: real.maker._id, rank: 1, tier: { tier: "gold", division: 3 } });
      await ctx.db.insert("overallGroups", { season, entry, group: "legend" });
      // The real manager and a test manager follow each other, and block.
      const [mine, theirs] = [real.maker._id, real.member._id];
      await ctx.db.insert("follows", { follower: mine, followed: theirs, accepted: true });
      await ctx.db.insert("follows", { follower: theirs, followed: mine, accepted: false });
      await ctx.db.insert("blocks", { blocker: mine, blocked: theirs });
    });
    return { t, maker: real.maker };
  }

  test("a region's teams, leagues, points and ranks go; its prices and gameweeks stay, and the other region is untouched", async () => {
    const { t, maker } = await january();
    const before = await held(t);
    const lecEntries = await t.run(async (ctx) => (await ctx.db.query("entries").collect()).length / 2);

    await wipe(t, LCK);
    const after = await held(t);
    for (const table of ["competitions", "seasons", "gameweeks", "prices", "teams", "priceMoves"]) expect([table, after[table]]).toEqual([table, before[table]]);
    for (const table of ["leagueRemovals", "entryGameweeks", "seasonFinishes", "overallGroups", "deadlineTiers", "tierPicks", "weekFigures", "weekStats", "seriesPoints", "testManagerWeeks", "buffPlays", "limitlessPicks", "capFixes"]) expect([table, after[table]]).toEqual([table, undefined]);
    expect(after.entries).toBe(lecEntries);
    // A new league's table must not count a week whose points are gone (#758).
    expect((await t.run((ctx) => ctx.db.query("gameweeks").collect())).filter((week) => week.pointsIn)).toEqual([]);
    // Every manager still has an LEC team, so none is gone yet.
    expect(after.managers).toBe(before.managers);
    expect([after.follows, after.blocks]).toEqual([2, 1]);
    const leagueSeasons = await t.run(async (ctx) => (await ctx.db.query("leagues").collect()).map((league) => league.season));
    expect(new Set(leagueSeasons).size).toBe(1);

    await wipe(t, "LEC");
    const last = await held(t);
    for (const table of ["entries", "picks", "leagues", "leagueEntries", "follows", "blocks"]) expect([table, last[table]]).toEqual([table, undefined]);
    // The test managers are gone; the real one keeps their account, to pick a new team.
    expect(await t.run(async (ctx) => (await ctx.db.query("managers").collect()).map((manager) => manager._id))).toEqual([maker._id]);
    expect(await failedJobs(t)).toEqual([]);
  }, 120_000);

  test("a week past its deadline and not final refuses the wipe, which changes nothing; once it's final the wipe runs and the five-minute job has no week to score (#1328)", async () => {
    const { t } = await january();
    const weekOne = () => t.run(async (ctx) => gameweekOf(ctx, (await requireSeason(ctx, LCK, YEAR)).season._id, 1));
    const { _id: gameweek, deadline } = await weekOne();
    vi.setSystemTime(deadline + 1);
    await t.run((ctx) => ctx.db.patch(gameweek, { state: "live" }));
    const before = await held(t);

    await expect(wipe(t, LCK)).rejects.toThrow("Gameweek 1 is live");
    expect(await held(t)).toEqual(before);

    await t.run((ctx) => ctx.db.patch(gameweek, { state: "final" }));
    await wipe(t, LCK);
    const { season } = await weekOne();
    const open = await t.query(internal.gameweeks.finishWeek.openWeeks, {});
    expect(open.filter((week) => week.season === season)).toEqual([]);
    expect((await held(t)).weekStats).toBeUndefined();
    expect(await failedJobs(t)).toEqual([]);
  }, 120_000);

  test("a season that isn't stored is said so, not taken as wiped", async () => {
    const t = await world();
    await expect(wipe(t, "LPL")).rejects.toThrow("LPL");
  });
});

describe("the Sim page's Start and Wipe (#768)", () => {
  const MANAGERS = 30;
  const startsAt = runStart(LCK_2026_SIM.gameweeks.map((gameweek) => Date.parse(gameweek.deadline)));
  const state = (t: World) => asAdmin(t).query(sim.simState, {});

  /** The 2026 sim loaded, as `npm run sim:load` does: its season and the first two weeks' games. */
  async function load(t: World) {
    const weekThree = Date.parse(LCK_2026_SIM.gameweeks[2]!.deadline);
    const rows = OE_2026_ROWS.filter((row) => Date.parse(`${row.date!.replace(" ", "T")}Z`) < weekThree);
    for (const step of simLoadSteps(rows, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
  }

  /** The squads signed up, in order, to tell one run from the next. */
  const squads = (t: World) =>
    t.run(async (ctx) => (await ctx.db.query("picks").collect()).map(({ gameweek, slot, team, role, handle, captain }) => [gameweek, slot, team, role, handle, captain].join(" ")));

  test("a run starts, is wiped mid-season with nothing left, and starts again the same", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest({ schema, modules, transactionLimits: { bytesWritten: WRITE_LIMIT_BYTES } });
    await load(t);
    const loaded = await held(t);
    expect(await state(t)).toMatchObject({ now: startsAt, start: 1000 });

    await asAdmin(t).mutation(sim.start, { managers: MANAGERS });
    expect(await state(t)).toMatchObject({ playing: true });
    await finish(t);
    expect(await state(t)).toMatchObject({ now: startsAt, playing: false, start: null });
    expect((await held(t)).managers).toBe(MANAGERS);
    await expect(asAdmin(t).mutation(sim.start, { managers: MANAGERS })).rejects.toThrow("No run is waiting to start");
    const first = await squads(t);

    for (let day = 0; day < 3; day++) {
      const { now } = (await state(t)) as { now: number };
      await asAdmin(t).mutation(sim.nextDay, { competition: SIM_PLAN.league, at: now });
      await finish(t);
    }
    // An alert of the run's goes with it; one of the site's own stays.
    await t.run(async (ctx) => {
      const alert = { at: 0, matchDayEnd: 0, kind: "pageError" as const, message: "Broke", names: [] };
      await ctx.db.insert("alerts", { ...alert, season: (await ctx.db.query("seasons").first())!._id });
      await ctx.db.insert("alerts", alert);
    });
    expect(await held(t)).toMatchObject({ liveFrames: expect.any(Number), entryGameweeks: expect.any(Number), priceMoves: expect.any(Number) });

    await asAdmin(t).mutation(sim.wipe, {});
    await expect(asAdmin(t).mutation(sim.wipe, {})).rejects.toThrow("Still playing the last press");
    await finish(t);
    const { teams, players } = loaded;
    expect(await held(t)).toEqual({ competitions: 1, seasons: 1, teams, players, alerts: 1 });
    expect(await state(t)).toEqual({ sim: true, now: null });

    await load(t);
    expect(await held(t)).toEqual({ ...loaded, alerts: 1 });
    await asAdmin(t).mutation(sim.start, { managers: MANAGERS });
    await finish(t);
    expect(await squads(t)).toEqual(first);
    expect(await failedJobs(t)).toEqual([]);
  }, 300_000);

  test("a wipe with replays still playing clears them too, and their next read finds nothing to do", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await load(t);
    await asAdmin(t).mutation(sim.nextDay, { competition: SIM_PLAN.league, at: startsAt });
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").unique())!._id, { playing: undefined }));
    expect(await state(t)).toMatchObject({ playing: false, replaying: expect.any(Number) });
    expect((await held(t)).liveFrames).toBeGreaterThan(0);
    await asAdmin(t).mutation(sim.wipe, {});
    await finish(t);
    expect((await held(t)).liveFrames).toBeUndefined();
    expect(await state(t)).toEqual({ sim: true, now: null });
  }, 300_000);

  test("a wipe that stopped part-way can't be started, only wiped again", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.simSeason.loadSimSeason, {});
    await t.mutation(internal.admin.clock.startSimClock, { at: startsAt });
    expect(await state(t)).toMatchObject({ start: 1000 });
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) await ctx.db.delete(gameweek._id);
    });
    expect(await state(t)).toMatchObject({ start: null });
    await expect(asAdmin(t).mutation(sim.start, { managers: MANAGERS })).rejects.toThrow("No run is waiting to start");
    await asAdmin(t).mutation(sim.wipe, {});
    await finish(t);
    expect(await state(t)).toEqual({ sim: true, now: null });
  });

  test("Start wants a loaded season and 1 to 1,000 test managers", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await expect(asAdmin(t).mutation(sim.start, { managers: MANAGERS })).rejects.toThrow("No run is waiting to start");
    for (const managers of [0, 1001, 2.5]) await expect(asAdmin(t).mutation(sim.start, { managers })).rejects.toThrow("A run has 1 to 1000 test managers.");
  });

  test("both are an admin's, on the sim alone", async () => {
    const t = await world();
    expect(await refusal(asAdmin(t).mutation(sim.start, { managers: MANAGERS }))).toEqual({ rule: "notSim" });
    expect(await refusal(asAdmin(t).mutation(sim.wipe, {}))).toEqual({ rule: "notSim" });
    vi.stubEnv(SIM_SETTING, "true");
    expect(await refusal(signedInAs(t, "manager").mutation(sim.start, { managers: MANAGERS }))).toMatchObject({ rule: "notAdmin" });
    expect(await refusal(signedInAs(t, "manager").mutation(sim.wipe, {}))).toMatchObject({ rule: "notAdmin" });
  });
});
