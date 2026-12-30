// Which gameweek a series' link is in and its teams' records, as the server reads them (spec/12, Series page; #515).
import { afterEach, describe, expect, test, vi } from "vitest";
import { MS_PER_HOUR } from "../../shared/time";
import { SIM_SETTING } from "../admin/clock";
import { api, internal } from "../_generated/api";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { LCK } from "../world/season.fixture";
import { world } from "./pointsStore.fixture";

type T = Awaited<ReturnType<typeof world>>["t"];
const START = OE_GAME_1.startedAt;
const placeOf = (t: T, series: string) => t.query(api.gameweeks.seriesPage.seriesPlace, { ...LCK, series });

afterEach(() => vi.unstubAllEnvs());

describe("a series' link", () => {
  test("a stored series: its gameweek, its start, and each team's record in the split", async () => {
    const { t, series } = await world();
    const place = (await placeOf(t, series))!;
    expect(place).toMatchObject({ gameweek: 1, split: 1, startsAt: START, teams: expect.arrayContaining(["BRO", "KRX"]), rules: { bestGames: 2 } });
    // BRION lost it (myPoints.test.ts), and it is the only one played.
    expect(Object.fromEntries(place.teams.map((team, i) => [team, place.records[i]]))).toEqual({ BRO: [0, 1], KRX: [1, 0] });
  });

  test("a record counts neither the next split's series nor one read part-way", async () => {
    const { t, series, season } = await world();
    await t.run(async (ctx) => {
      const deadline = START + 48 * MS_PER_HOUR;
      for (const { _id, number } of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
        if (number !== 1) await ctx.db.patch(_id, { split: 2, deadline: deadline + (number - 2) * MS_PER_HOUR });
      }
      const { teams, score, endedAt, settledStatsIn, waiting } = (await ctx.db.get(series))!;
      const other = { teams, settledStatsIn, waiting };
      await ctx.db.insert("series", { ...other, score, endedAt: deadline + MS_PER_HOUR });
      await ctx.db.insert("series", { ...other, score: [1, 1], endedAt: endedAt + MS_PER_HOUR });
    });
    const place = (await placeOf(t, series))!;
    expect(Object.fromEntries(place.teams.map((team, i) => [team, place.records[i]]))).toEqual({ BRO: [0, 1], KRX: [1, 0] });
  });

  test("a record waits for the league page: a series it has with more games won than are stored isn't in it yet (#1050)", async () => {
    const { t, series, season } = await world();
    const listed = await t.run((ctx) =>
      ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: START, wins: [2, 2], games: [], started: [], state: "stopped" }),
    );
    const records = async () => {
      const place = (await placeOf(t, series))!;
      return Object.fromEntries(place.teams.map((team, i) => [team, place.records[i]]));
    };
    expect(await records()).toEqual({ BRO: [0, 0], KRX: [0, 0] });
    await t.run((ctx) => ctx.db.patch(listed, { wins: [1, 2] }));
    expect(await records()).toEqual({ BRO: [0, 1], KRX: [1, 0] });
    // Stored part-way, the league page's result counts, as one it has over before any of its stats are stored (#1081).
    await t.run(async (ctx) => {
      const { score } = (await ctx.db.get(series))!;
      await ctx.db.patch(series, { score: score.map((won) => (won === Math.max(...score) ? 1 : 0)) });
      await ctx.db.patch(listed, { wins: [2, 1] });
    });
    expect(await records()).toEqual({ BRO: [1, 0], KRX: [0, 1] });
  });

  test("lolesports.com's id opens the series before it is stored and after", async () => {
    const { t, season } = await world();
    const listed = { season, startsAt: START + 2 * MS_PER_HOUR, games: [], started: [], state: "toCome" as const };
    await t.run(async (ctx) => {
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "m1", teams: ["T1", "BRO"] });
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "m2", teams: ["T1", null] });
    });
    expect(await placeOf(t, "m1")).toMatchObject({ gameweek: 1, teams: ["T1", "BRO"], startsAt: listed.startsAt, records: [[0, 0], [0, 1]] });
    expect(await placeOf(t, "m2")).toBeNull();
  });

  test("a series over on the league page counts before it is stored; postponed or level in games, it doesn't (#1081)", async () => {
    const { t, season } = await world();
    const listed = { season, games: [], started: [], state: "stopped" as const, teams: ["T1", "GEN"] };
    await t.run(async (ctx) => {
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "over", startsAt: START + MS_PER_HOUR, wins: [2, 1] });
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "postponed", startsAt: START + 24 * MS_PER_HOUR });
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "level", startsAt: START + 48 * MS_PER_HOUR, wins: [1, 1] });
    });
    expect(await placeOf(t, "over")).toMatchObject({ teams: ["T1", "GEN"], records: [[1, 0], [0, 1]] });
  });

  test("a series the league page moved to a later day counts once, and the later day's link opens it (#1199)", async () => {
    const { t, season, series } = await world();
    const friday = START + 48 * MS_PER_HOUR;
    await t.run(async (ctx) => {
      const { score, endedAt } = (await ctx.db.get(series))!;
      await ctx.db.patch(series, { endedAt: Math.max(endedAt, friday + 2 * MS_PER_HOUR) });
      // BRION lost it: the page's wins in its own teams' order.
      const wins = [Math.min(...score), Math.max(...score)];
      await ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: friday, wins, bestOf: 3, games: [], started: [], state: "stopped" });
    });
    const records = (place: Awaited<ReturnType<typeof placeOf>>) => Object.fromEntries(place!.teams.map((team, i) => [team, place!.records[i]]));
    expect(records(await placeOf(t, series))).toEqual({ BRO: [0, 1], KRX: [1, 0] });
    expect(records(await placeOf(t, "m1"))).toEqual({ BRO: [0, 1], KRX: [1, 0] });
  });

  test("a 1-0 halted on Wednesday and listed again for Friday is in no record on Thursday (#1264)", async () => {
    const { t, season, series } = await world();
    const friday = START + 48 * MS_PER_HOUR;
    await t.run(async (ctx) => {
      const { score } = (await ctx.db.get(series))!;
      await ctx.db.patch(series, { score: score.map((won) => (won === Math.max(...score) ? 1 : 0)), endedAt: START + MS_PER_HOUR });
      await ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: friday, bestOf: 3, games: [], started: [], state: "toCome" });
    });
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: START + 24 * MS_PER_HOUR });
    expect((await placeOf(t, series))!.records).toEqual([[0, 0], [0, 0]]);
  });

  test("a league page result that starts after now counts in no record, though its listing is read (#1264)", async () => {
    const { t, season, series } = await world();
    await t.run((ctx) =>
      ctx.db.insert("scheduledSeries", { season, matchId: "later", teams: ["T1", "GEN"], startsAt: START + 48 * MS_PER_HOUR, wins: [2, 0], bestOf: 3, games: [], started: [], state: "stopped" }),
    );
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: START + 24 * MS_PER_HOUR });
    expect(await placeOf(t, "later")).toMatchObject({ teams: ["T1", "GEN"], records: [[0, 0], [0, 0]] });
    expect((await placeOf(t, series))!.records.flat().sort()).toEqual([0, 0, 1, 1]);
  });

  // Issue 1194's Done: a series with a game stored stays in game 1's week.
  test("the link of a series stored 1-0, the rest listed again past the next deadline, opens game 1's week and its series (#1261)", async () => {
    const { t, season, series } = await world();
    const rest = START + 48 * MS_PER_HOUR;
    await t.run(async (ctx) => {
      await ctx.db.patch(series, { score: [1, 0] });
      await ctx.db.insert("scheduledSeries", { season, matchId: "rest", teams: ["BRO", "KRX"], startsAt: rest, bestOf: 3, games: [], started: [], state: "toCome" });
      await ctx.db.insert("scheduledSeries", { season, matchId: "own", teams: ["T1", "GEN"], startsAt: rest, bestOf: 3, games: [], started: [], state: "toCome" });
    });
    expect(await placeOf(t, "rest")).toMatchObject({ gameweek: 1, startsAt: START });
    expect(await placeOf(t, "own")).toMatchObject({ gameweek: 2, startsAt: rest });
  });

  // Issue 1194's Done: a series with a game read stays in game 1's week, though nothing of it is stored.
  test("the link of a series 1-0 on the page with nothing stored, its game 1 kept, opens game 1's week (#1270)", async () => {
    const { t, season } = await world();
    const rest = START + 48 * MS_PER_HOUR;
    const gameOne = START + MS_PER_HOUR;
    const listed = { season, startsAt: rest, bestOf: 3, games: [], started: [], state: "toCome" as const };
    await t.run(async (ctx) => {
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "kept", teams: ["T1", "HLE"], wins: [1, 0], playedFrom: gameOne });
      await ctx.db.insert("scheduledSeries", { ...listed, matchId: "own", teams: ["T1", "GEN"] });
    });
    expect(await placeOf(t, "kept")).toMatchObject({ gameweek: 1, startsAt: gameOne });
    expect(await placeOf(t, "own")).toMatchObject({ gameweek: 2, startsAt: rest });
  });

  test("on the sim, one its clock hasn't reached is in no record yet", async () => {
    const { t } = await world();
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: START - 1 });
    expect(await placeOf(t, OE_GAME_1.gameId)).toMatchObject({ gameweek: 1, startsAt: START, records: [[0, 0], [0, 0]] });
  });

  test("on the sim, one still being replayed is in no record until its replay ends", async () => {
    const { t, season, series } = await world();
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: START + 24 * MS_PER_HOUR });
    const replay = await t.run((ctx) => ctx.db.insert("liveFrames", { season, esportsGameId: OE_GAME_1.gameId, state: "polling", since: START, readAt: null, reading: null }));
    // Nor by the league page, which has it over.
    await t.run((ctx) => ctx.db.insert("scheduledSeries", { season, matchId: "m0", startsAt: START, teams: ["BRO", "KRX"], wins: [0, 2], games: [], started: [], state: "stopped" }));
    expect((await placeOf(t, series))!.records).toEqual([[0, 0], [0, 0]]);
    await t.run((ctx) => ctx.db.patch(replay, { state: "finished" }));
    expect((await placeOf(t, series))!.records.flat().sort()).toEqual([0, 0, 1, 1]);
  });

  test("on the sim, a replayed game that isn't stored is logged, and the rest still show", async () => {
    const { t, season, series } = await world();
    vi.stubEnv(SIM_SETTING, "true");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await t.mutation(internal.admin.clock.startSimClock, { at: START + 24 * MS_PER_HOUR });
    await t.run((ctx) => ctx.db.insert("liveFrames", { season, esportsGameId: "not-stored", state: "polling", since: START, readAt: null, reading: null }));
    expect((await placeOf(t, series))!.records.flat().sort()).toEqual([0, 0, 1, 1]);
    expect(logged).toHaveBeenCalledWith(expect.stringContaining("not-stored"));
    logged.mockRestore();
  });

  test("none for an id no series has, or one from before the season", async () => {
    const { t, series, season } = await world();
    expect(await placeOf(t, "nobody")).toBeNull();
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) await ctx.db.patch(row._id, { deadline: row.deadline + 365 * 24 * MS_PER_HOUR });
    });
    expect(await placeOf(t, series)).toBeNull();
  });
});
