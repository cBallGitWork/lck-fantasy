// The season's series and rosters as Schedule reads them (spec/12, LCK hub).
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { SIM_SETTING } from "../admin/clock";
import { api, internal } from "../_generated/api";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import schema from "../schema";
import type { Pick } from "../squads/squad";
import { modules } from "../test.setup";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { LCK } from "../world/season.fixture";
import { dropKeptSettings } from "./gameweek.setup";
import { shownPick } from "./seasonSchedule";
import { SQUAD_PRICE, world } from "./pointsStore.fixture";
import { storeMarkets } from "../world/markets";

const START = OE_GAME_1.startedAt;
const schedule = api.gameweeks.seasonSchedule.seasonSchedule;

afterEach(() => vi.unstubAllEnvs());

/** `world`'s season, its gameweeks a week apart from the first series' and in two stages, the second a knockout
 *  from gameweek 3, on the sim just before that series. */
async function sim() {
  const w = await world();
  const { t, season, series } = w;
  vi.stubEnv(SIM_SETTING, "true");
  const deadline = (number: number) => START - MS_PER_HOUR + (number - 1) * 7 * MS_PER_DAY;
  await t.run(async (ctx) => {
    // As 2026's: the knockout told only by its bigger team cap, its transfers as ordinary (Craig, 21 Dec 2026).
    const stage = { split: 1, budget: null, unlimitedTransfers: false };
    await ctx.db.patch(season, { stages: [{ ...stage, name: "Groups", teamCap: 2 }, { ...stage, name: "Playoffs", teamCap: 3 }] });
    for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
      await ctx.db.patch(row._id, { split: 1, deadline: deadline(row.number), stage: row.number < 3 ? "Groups" : "Playoffs", state: "toCome" });
    }
    await dropKeptSettings(ctx, season);
    // One more series an hour into each later gameweek.
    const { teams, score, settledStatsIn, waiting } = (await ctx.db.get(series))!;
    for (const number of [2, 3, 4]) {
      const startedAt = deadline(number) + MS_PER_HOUR;
      await ctx.db.insert("series", { teams, score, settledStatsIn, waiting, startedAt, endedAt: startedAt + 2 * MS_PER_HOUR });
    }
  });
  await t.mutation(internal.admin.clock.startSimClock, { at: START - 1 });
  const setClock = (now: number) => t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").unique())!._id, { now }));
  const finish = (last: number) => t.run(async (ctx) => {
    for (const row of await ctx.db.query("gameweeks").collect()) if (row.number <= last) await ctx.db.patch(row._id, { state: "final" });
  });
  const read = async () => (await t.query(schedule, LCK))!;
  /** Each series' gameweek and score. */
  const shown = async () => (await read()).series.map(({ gameweek, score }) => [gameweek, score]);
  return { ...w, deadline, setClock, finish, read, shown };
}

describe("the season's series", () => {
  test("the sim's: its stages by first deadline, a series to come with no score, and nothing of a stage yet to start", async () => {
    const { read, shown, deadline } = await sim();
    expect(await read()).toMatchObject({
      split: 1, gameweek: 1, deadline: deadline(2), nextDeadline: deadline(3), listed: [], simNow: START - 1,
      stages: [{ name: "Groups", startsAt: deadline(1), gameweeks: [1, 2] }, { name: "Playoffs", startsAt: deadline(3), gameweeks: [3, 4] }],
    });
    expect(await shown()).toEqual([[1, null], [2, null]]);
  });

  test("a series over shows its score, and one still being replayed doesn't until its replay ends", async () => {
    const { t, season, setClock, read, shown } = await sim();
    await setClock(START + MS_PER_DAY);
    const replay = await t.run((ctx) => ctx.db.insert("liveFrames", { season, esportsGameId: OE_GAME_1.gameId, state: "polling", since: START, readAt: null, reading: null }));
    expect(await shown()).toEqual([[1, null], [2, null]]);
    await t.run((ctx) => ctx.db.patch(replay, { state: "finished" }));
    const [first] = (await read()).series;
    // BRION lost it (myPoints.test.ts).
    expect(first!.score![first!.teams.indexOf("BRO")]).toBeLessThan(first!.score![first!.teams.indexOf("KRX")]!);
  });

  test("a knockout's series show a week at a time, as the teams in a later round say who won this one", async () => {
    const { finish, setClock, deadline, shown } = await sim();
    await finish(2);
    await setClock(deadline(3) - 1);
    expect((await shown()).map(([gameweek]) => gameweek)).toEqual([1, 2, 3]);
    await finish(3);
    expect((await shown()).map(([gameweek]) => gameweek)).toEqual([1, 2, 3, 4]);
  });

  test("the 2026 sim in Split 2 Week 5, its Playoffs' first, shows none of Weeks 6 and 7's series (#1064)", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const weekFive = LCK_2026_SIM.gameweeks.find((one) => one.stage === "Playoffs")!;
    const later = LCK_2026_SIM.gameweeks.filter((one) => one.stage === "Playoffs" && one.number > weekFive.number).map((one) => one.number);
    const from = Date.parse(weekFive.deadline);
    const t = convexTest({ schema, modules });
    await t.mutation(internal.world.simSeason.loadSimSeason, {});
    const rows = simRows(SIM_PLAN, OE_2026_ROWS).filter((row) => Date.parse(`${row.date!.replace(" ", "T")}Z`) >= from);
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: SIM_PLAN.league });
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(row._id, { state: row.number < weekFive.number ? "final" : "toCome" });
    });
    await t.mutation(internal.admin.clock.startSimClock, { at: from + 1 });
    const stored = await t.run((ctx) => ctx.db.query("series").collect());
    expect(stored.length).toBeGreaterThan(2);
    const weeks = new Set((await t.query(schedule, { competition: SIM_PLAN.league, year: SIM_PLAN.year }))!.series.map(({ gameweek }) => gameweek));
    expect([weekFive.number, ...later]).toEqual([16, 17, 18]);
    expect([...weeks]).toEqual([weekFive.number]);
  }, 60_000);

  test("the real site's: the league page's too, once both teams are known; a season with no stages has its splits", async () => {
    const { t, season } = await world();
    const row = { season, startsAt: START + 2 * MS_PER_HOUR, games: [], started: [] };
    await t.run(async (ctx) => {
      await ctx.db.patch(season, { stages: undefined });
      for (const gameweek of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(gameweek._id, { stage: undefined });
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "m1", teams: ["T1", "BRO"], wins: [2, 0], bestOf: 3, state: "stopped" });
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "m2", teams: ["T1", null], state: "toCome" });
    });
    const read = (await t.query(schedule, LCK))!;
    expect(read.listed).toEqual([{ id: "m1", gameweek: 1, startsAt: row.startsAt, teams: ["T1", "BRO"], wins: [2, 0], bestOf: 3, over: true }]);
    expect(read.stages.map(({ name }) => name)).toEqual(["LCK Cup"]);
    expect(read.simNow).toBeNull();
  });

  test("the real site's stored series shows no score until the league page has it over with every game won there stored (#1050)", async () => {
    const { t, season } = await world();
    const listed = await t.run((ctx) =>
      ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: START, wins: [1, 1], games: [], started: [], state: "reading" }),
    );
    const scores = async () => (await t.query(schedule, LCK))!.series.map(({ score }) => score);
    expect(await scores()).toEqual([null]);
    await t.run((ctx) => ctx.db.patch(listed, { wins: [2, 2], state: "stopped" }));
    expect(await scores()).toEqual([null]);
    await t.run((ctx) => ctx.db.patch(listed, { wins: [1, 2] }));
    expect((await scores())[0]).not.toBeNull();
  });

  test("a stored series names its listing on the day the league page moved it to (#1199)", async () => {
    const { t, season, series } = await world();
    const { score, endedAt } = (await t.run((ctx) => ctx.db.get(series)))!;
    const friday = START + 2 * MS_PER_DAY;
    await t.run(async (ctx) => {
      await ctx.db.patch(series, { endedAt: Math.max(endedAt, friday + 2 * MS_PER_HOUR) });
      await ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: friday, wins: score, bestOf: 3, games: [], started: [], state: "stopped" });
    });
    expect((await t.query(schedule, LCK))!.series).toMatchObject([{ id: series, startsAt: START, listedAs: "m1" }]);
  });

  test("none for a season that isn't stored", async () => {
    const { t } = await world();
    expect(await t.query(schedule, { ...LCK, year: 1999 })).toBeNull();
    expect(await t.query(api.gameweeks.seasonSchedule.teamRosters, { ...LCK, year: 1999 })).toEqual([]);
  });
});

test("each team's roster at the week's prices, still there once the season's last deadline has passed", async () => {
  const { t } = await world();
  const bro = async () => (await t.query(api.gameweeks.seasonSchedule.teamRosters, LCK)).find((one) => one.team === "BRO")!.picks;
  const before = await bro();
  expect(before).toContainEqual({ id: "Morgan", teamId: "BRO", role: "top", won: SQUAD_PRICE, name: "Morgan" });
  expect(before.filter((pick) => pick.role === "coach")).toHaveLength(1);
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(row._id, { deadline: row.number });
  });
  expect(await bro()).toContainEqual(before.find((pick) => pick.id === "Morgan"));
});

test("every gameweek's deadline is the one stored now, moved or not, for a visitor; none for a season that isn't stored (#1058)", async () => {
  const { t, season } = await world();
  const deadlines = api.gameweeks.seasonSchedule.seasonDeadlines;
  const before = await t.query(deadlines, LCK);
  expect(before.map(({ week }) => week)).toEqual([1, 2, 3, 4]);
  const moved = before[3]!.deadline - 2 * MS_PER_HOUR;
  await t.run(async (ctx) => {
    const week4 = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", 4)).unique())!;
    await ctx.db.patch(week4._id, { deadline: moved, movedFrom: week4.deadline });
  });
  expect(await t.query(deadlines, LCK)).toEqual([...before.slice(0, 3), { week: 4, deadline: moved }]);
  expect(await t.query(deadlines, { ...LCK, year: 1999 })).toEqual([]);
});

test("an academy player is marked, for Teams' academy column (spec/12, Teams)", async () => {
  const { t } = await world();
  await t.run(async (ctx) => {
    const season = (await ctx.db.query("seasons").first())!;
    await ctx.db.insert("prices", { season: season._id, fromGameweek: 1, team: "BRO", role: "top", handle: "Academic", won: 5_000_000, academy: true });
    await storeMarkets(ctx, season._id);
  });
  const bro = (await t.query(api.gameweeks.seasonSchedule.teamRosters, LCK)).find((one) => one.team === "BRO")!.picks;
  expect(bro).toContainEqual({ id: "Academic", teamId: "BRO", role: "top", won: 5_000_000, name: "Academic", academy: true });
  expect(bro.find((pick) => pick.id === "Morgan")).not.toHaveProperty("academy");
});

test("an LEC player carries his nationality from the rosters file before his first game is stored; an LCK player and a coach carry none (spec/16, Flags)", async () => {
  const { t } = await world();
  const lec = { competition: "LEC", year: 2027 };
  const shown = (names: { competition: string; year: number }, pick: Pick) => t.run((ctx) => shownPick(ctx, names, pick));
  expect(await shown(lec, { id: "Caps", teamId: "G2", role: "mid" })).toEqual({ name: "Caps", nationality: "Denmark" });
  expect(await shown(lec, { id: "G2", teamId: "G2", role: "coach" })).not.toHaveProperty("nationality");
  expect(await shown(LCK, { id: "Faker", teamId: "T1", role: "mid" })).toEqual({ name: "Faker" });
});
