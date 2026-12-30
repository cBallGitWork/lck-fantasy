// A gameweek's live games and series to come, as the server reads them (spec/11, Live; #515).
import { afterEach, describe, expect, test, vi } from "vitest";
import { SIM_SETTING } from "../admin/clock";
import { REMADE_ID } from "../admin/simTrouble";
import type { WithoutSystemFields } from "convex/server";
import { api, internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { LIVE_WINDOWS } from "../feeds/fixtures/live.fixture";
import { readWindow, type LiveWindow } from "../feeds/liveWindow";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { LCK } from "../world/season.fixture";
import { MS_PER_HOUR } from "../../shared/time";
import { world } from "./pointsStore.fixture";

const { liveGames, weekSchedule } = api.gameweeks.liveWeek;
type T = Awaited<ReturnType<typeof world>>["t"];
type World = Awaited<ReturnType<typeof world>>;
const { start, beforeFirstBlood, firstBlood, at15, end } = LIVE_WINDOWS;
const SINCE = OE_GAME_1.startedAt;
const AT = 15;

const readingOf = (...windows: LiveWindow[]) => windows.reduce<ReturnType<typeof readWindow> | null>((read, window) => readWindow(read, window, AT), null)!;
const games = (t: T, finished: boolean, gameweek = 1) => t.query(liveGames, { ...LCK, gameweek, finished });

async function frame({ t, season }: World, esportsGameId: string, state: "polling" | "down" | "finished", reading: ReturnType<typeof readingOf> | null, since = SINCE) {
  await t.run((ctx) => ctx.db.insert("liveFrames", { esportsGameId, season, state, since, readAt: reading && since, reading }));
}

afterEach(() => vi.unstubAllEnvs());

describe("the week's live games", () => {
  test("each pick we know scores by the season's table, by the key his squad holds him under", async () => {
    const all = await world();
    await frame(all, "x1", "finished", readingOf(start, beforeFirstBlood, firstBlood, at15, end));
    const [game] = await games(all.t, true);
    // LYON aren't one of the LCK's, so only Gen.G's six score.
    expect(game!.reading).toMatchObject({ finished: true, teams: ["GEN"] });
    expect(game!.reading!.picks.map(({ key }) => key).sort()).toEqual(["coach:GEN", "player:Canyon", "player:Chovy", "player:Duro", "player:Kiin", "player:Ruler"]);
    const kiin = game!.reading!.picks.find(({ key }) => key === "player:Kiin")!;
    expect(kiin).toMatchObject({ team: "GEN", lines: expect.arrayContaining(["goldLeadAt", "firstBlood"]), player: { champion: expect.any(String), kda: expect.any(Array) } });
    // The feed carries neither, so both wait for the final stats.
    expect(kiin.lines).not.toContain("soloKill");
    expect(kiin.lines).not.toContain("steal");
  });

  // spec/11-live-points.md, Final: renamed, he keeps his picks (#1049).
  test("a live reading with 'GEN Chovy ' scores for player:Chovy, and a renamed player's new name under his old handle", async () => {
    const all = await world();
    const reading = readingOf(start, end);
    const chovy = reading.players.find(({ name }) => name === "GEN Chovy")!;
    const kiin = reading.players.find(({ name }) => name === "GEN Kiin")!;
    chovy.name = "GEN Chovy ";
    Object.assign(kiin, { name: "GEN KiinNew", handle: "Kiin" });
    await frame(all, "x1", "finished", reading);
    const keys = (await games(all.t, true))[0]!.reading!.picks.map(({ key }) => key);
    expect(keys).toEqual(expect.arrayContaining(["player:Chovy", "player:Kiin"]));
    expect(keys).not.toContain("player:KiinNew");
  });

  test("those in play, a feed that went down among them, are read apart from those over", async () => {
    const all = await world();
    await frame(all, "x1", "finished", readingOf(start, end));
    await frame(all, "x2", "down", readingOf(start));
    await frame(all, "x3", "polling", null);
    expect((await games(all.t, true)).map(({ id }) => id)).toEqual(["x1"]);
    expect((await games(all.t, false)).map(({ id, state, reading }) => [id, state, reading === null])).toEqual([["x3", "polling", true], ["x2", "down", false]]);
  });

  test("only the week's own: none from another gameweek, nor for one the season hasn't", async () => {
    const all = await world();
    await frame(all, "x1", "polling", null, SINCE - 365 * 24 * MS_PER_HOUR);
    expect(await games(all.t, false)).toEqual([]);
    expect(await games(all.t, false, 99)).toEqual([]);
  });
});

describe("the week's schedule", () => {
  test("the league page's series, with the score it gives and whether it is over", async () => {
    const { t, season } = await world();
    const row = { season, startsAt: SINCE + MS_PER_HOUR, games: [{ esportsGameId: "x1", number: 1 }], started: [] };
    await t.run(async (ctx) => {
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "m1", teams: ["T1", null], wins: [1, 0], bestOf: 3, state: "reading" });
      // Stored before its teams were kept.
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "m2", state: "stopped" });
    });
    expect(await t.query(weekSchedule, { ...LCK, gameweek: 1 })).toEqual([
      { id: "m1", teams: ["T1", null], startsAt: row.startsAt, wins: [1, 0], bestOf: 3, over: false, games: [{ id: "x1", number: 1 }] },
      { id: "m2", teams: [null, null], startsAt: row.startsAt, wins: undefined, bestOf: undefined, over: true, games: [{ id: "x1", number: 1 }] },
    ]);
  });

  // spec/10, Gameweeks: a series counts in the week it is played; issue 1194's Done: one with a game stored stays in game 1's week.
  test("a series stored 1-0, the rest listed again past the next deadline, is game 1's week's, its games read there too (#1261)", async () => {
    const all = await world();
    const { t, season, series } = all;
    const rest = SINCE + 2 * 24 * MS_PER_HOUR;
    await t.run(async (ctx) => {
      await ctx.db.patch(series, { score: [1, 0] });
      const row = { season, startsAt: rest, bestOf: 3, state: "reading" as const, started: [] };
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "rest", teams: ["BRO", "KRX"], games: [{ esportsGameId: "x2", number: 2 }, { esportsGameId: "x3", number: 3 }] });
      await ctx.db.insert("scheduledSeries", { ...row, matchId: "own", teams: ["T1", "GEN"], games: [{ esportsGameId: "y1", number: 1 }] });
    });
    for (const [id, state] of [["x2", "finished"], ["x3", "polling"], ["y1", "polling"]] as const) await frame(all, id, state, readingOf(start), rest);
    const schedule = async (gameweek: number) => (await t.query(weekSchedule, { ...LCK, gameweek })).map(({ id }) => id);
    const ids = async (finished: boolean, gameweek: number) => (await games(t, finished, gameweek)).map(({ id }) => id);
    expect(await schedule(2)).toEqual(["own"]);
    expect([await ids(true, 2), await ids(false, 2)]).toEqual([[], ["y1"]]);
    expect(await schedule(1)).toEqual(["rest"]);
    expect([await ids(true, 1), await ids(false, 1)]).toEqual([["x2"], ["x3"]]);
  });

  test("the sim's are its stored games its clock hasn't reached, with no result told", async () => {
    const { t } = await world();
    const week = () => t.query(weekSchedule, { ...LCK, gameweek: 1 });
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: SINCE - 1 });
    const [series, ...more] = await week();
    expect(more).toEqual([]);
    expect(series).toEqual({ id: OE_GAME_1.gameId, teams: expect.arrayContaining(["BRO", "KRX"]), startsAt: SINCE, over: false, games: [] });
    await t.mutation(internal.admin.clock.startSimClock, { at: SINCE });
    expect(await week()).toEqual([]);
  });

  // #1253: a remade game 1 is stored as a game of its own, in no series; only its replay is listed.
  test("a remade game 1 stored earlier that day lists its pair once, at the replay's start", async () => {
    const { t } = await world();
    const remadeAt = SINCE - MS_PER_HOUR / 2;
    await t.run(async (ctx) => {
      const game: Partial<Doc<"games">> = { ...(await ctx.db.query("games").withIndex("by_startedAt", (q) => q.eq("startedAt", SINCE)).first())! };
      expect(game.series).toBeDefined();
      delete game._id;
      delete game._creationTime;
      delete game.series;
      await ctx.db.insert("games", { ...(game as WithoutSystemFields<Doc<"games">>), oeId: `${game.oeId}${REMADE_ID}`, startedAt: remadeAt });
    });
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: remadeAt - 1 });
    expect(await t.query(weekSchedule, { ...LCK, gameweek: 1 })).toEqual([expect.objectContaining({ id: OE_GAME_1.gameId, startsAt: SINCE })]);
  });
});
