import { afterEach, describe, expect, test, vi } from "vitest";
import { SIM_SETTING } from "../admin/clock";
import { api } from "../_generated/api";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { sum } from "../../shared/sum";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { patchGameweek } from "./gameweek.setup";
import { BRO_SQUAD, fourTransfers, world } from "./pointsStore.fixture";

const { playedGames, myWeekPoints } = api.gameweeks.myPoints;
type T = Awaited<ReturnType<typeof world>>["t"];

const played = async (t: T, gameweek = 1) => (await t.query(playedGames, { ...LCK, gameweek }))!;
const pickOf = (week: Awaited<ReturnType<typeof played>>, key: string) => week.series[0]!.picks.find((pick) => pick.key === key)!;

describe("a gameweek's played series (#515)", () => {
  test("each game says who played what, what gave points and which count", async () => {
    const { t, series } = await world();
    const week = await played(t);
    expect(week.series).toHaveLength(1);
    expect(week.series[0]).toMatchObject({ id: series, startedAt: OE_GAME_1.startedAt, teams: expect.arrayContaining(["BRO", "KRX"]) });
    const morgan = pickOf(week, "player:Morgan");
    // 5/0/6 ahead at 15, 1/2/3 and 4/4/7 ahead: 5, 0 and 3, his best two making 8 (pointsStore.test.ts).
    expect(morgan).toMatchObject({ team: "BRO", points: 8 });
    expect(morgan.games.map(({ game, points, counted }) => [game, points, counted])).toEqual([[1, 5, true], [2, 0, false], [3, 3, true]]);
    expect(morgan.games[0]!.player).toMatchObject({ kda: [5, 0, 6], champion: expect.any(String) });
    expect(morgan.games[0]!.lines).toEqual(expect.arrayContaining(["kills", "goldLeadAt"]));
    expect(morgan.games[1]!.lines).toEqual([]);
  });

  test("a coach's games have no champion, and the series lost is a row of its own", async () => {
    const { t } = await world();
    const coach = pickOf(await played(t), "coach:BRO");
    expect(coach).toMatchObject({ team: "BRO", coachResult: -1, points: 2 });
    expect(coach.games[0]).toEqual({ id: OE_GAME_1.gameId, game: 1, won: expect.any(Boolean), points: 3, counted: true, lines: ["firstTower", "mostDrakes", "mostBarons"], linePoints: { firstTower: 1, mostDrakes: 1, mostBarons: 1 }, lengthSeconds: expect.any(Number) });
  });

  test("a forfeit gives its winner's coach the series, with no games", async () => {
    const { t } = await world();
    await t.run(async (ctx) => {
      const { teams } = (await ctx.db.query("series").first())!;
      const at = OE_GAME_1.startedAt + 6 * MS_PER_HOUR;
      await ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score: [2, 0], endedAt: at, settledStatsIn: true, waiting: [] });
    });
    const forfeit = (await played(t)).series[1]!;
    expect(forfeit).toMatchObject({ score: [2, 0], startedAt: OE_GAME_1.startedAt + 6 * MS_PER_HOUR });
    expect(forfeit.picks.map(({ team, games, points }) => [team, games, points])).toEqual([[forfeit.teams[0], [], 3], [forfeit.teams[1], [], -1]]);
  });

  test("a series stored level has no win or loss yet: each coach has his games' points alone (#1079)", async () => {
    const { t, series } = await world();
    await t.run(async (ctx) => {
      const third = (await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series)).collect()).find((game) => game.gameNumber === 3)!;
      for (const row of await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", third._id)).collect()) await ctx.db.delete(row._id);
      await ctx.db.delete(third._id);
      await ctx.db.patch(series, { score: [1, 1] });
    });
    const week = await played(t);
    for (const key of ["coach:BRO", "coach:KRX"]) {
      const coach = pickOf(week, key);
      expect(coach.games).toHaveLength(2);
      expect(coach).not.toHaveProperty("coachResult");
      expect(coach.points).toBe(sum(coach.games.map((game) => game.points)));
    }
  });

  test("a series stored 1-0 the league page has going on, or over at 1-2, has no win or loss yet (#1151)", async () => {
    const { t, season, series } = await world();
    await patchGameweek(t, season, 1, { state: "live" });
    const listing = await t.run(async (ctx) => {
      for (const game of (await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series)).collect()).filter((one) => one.gameNumber > 1)) {
        for (const row of await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect()) await ctx.db.delete(row._id);
        await ctx.db.delete(game._id);
      }
      await ctx.db.patch(series, { score: [1, 0] });
      return ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: OE_GAME_1.startedAt, wins: [1, 0], bestOf: 3, games: [], started: [], state: "reading" });
    });
    const noResult = async () => {
      const week = await played(t);
      for (const key of ["coach:BRO", "coach:KRX"]) {
        const coach = pickOf(week, key);
        expect(coach.games).toHaveLength(1);
        expect(coach).not.toHaveProperty("coachResult");
        expect(coach.points).toBe(coach.games[0]!.points);
      }
    };
    await noResult();
    await t.run((ctx) => ctx.db.patch(listing, { wins: [1, 2], state: "stopped" }));
    await noResult();
  });

  test("a series stored in full at 1-2, as the league page has it, keeps its win and loss (#1151)", async () => {
    const { t, season } = await world();
    await patchGameweek(t, season, 1, { state: "live" });
    await t.run((ctx) => ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["BRO", "KRX"], startsAt: OE_GAME_1.startedAt, wins: [1, 2], bestOf: 3, games: [], started: [], state: "stopped" }));
    const week = await played(t);
    expect(pickOf(week, "coach:BRO")).toMatchObject({ coachResult: -1, points: 2 });
    expect(pickOf(week, "coach:KRX")).toMatchObject({ coachResult: 3 });
  });

  test("a series is Not final until 3 hours after it ends with its settled stats in, or the week is final", async () => {
    const { t, season, series } = await world();
    await patchGameweek(t, season, 1, { state: "live" });
    await t.run((ctx) => ctx.db.patch(series, { settledStatsIn: false }));
    expect(await played(t)).toMatchObject({ final: false, series: [{ final: false }] });
    await t.run((ctx) => ctx.db.patch(series, { settledStatsIn: true }));
    expect(await played(t)).toMatchObject({ final: false, series: [{ final: true }] });
    await t.run((ctx) => ctx.db.patch(series, { endedAt: Date.now() - 2 * MS_PER_HOUR }));
    expect(await played(t)).toMatchObject({ final: false, series: [{ final: false }] });
    await t.run((ctx) => ctx.db.patch(series, { settledStatsIn: false }));
    await patchGameweek(t, season, 1, { state: "final" });
    expect(await played(t)).toMatchObject({ final: true, series: [{ final: true }] });
  });

  test("solo kills and steals wait for the series to be final, in the lines and the points (spec/11, Live; #758)", async () => {
    const { t, season, series } = await world();
    await patchGameweek(t, season, 1, { state: "live" });
    await t.run(async (ctx) => {
      const morgan = (await ctx.db.query("players").collect()).find((one) => one.handle === "Morgan")!;
      const first = (await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series)).collect()).find((game) => game.gameNumber === 1)!;
      const stats = (await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", first._id)).collect()).find((row) => row.player === morgan._id)!;
      await ctx.db.patch(stats._id, { soloKills: 2, steals: 1 });
      await ctx.db.patch(series, { endedAt: Date.now() - 2 * MS_PER_HOUR });
    });
    const gameOne = async () => pickOf(await played(t), "player:Morgan").games[0]!;
    // Not final: game 1 scores its 5 with no solo kill or steal (the first test).
    expect(await gameOne()).toMatchObject({ points: 5 });
    expect((await gameOne()).lines).not.toEqual(expect.arrayContaining(["soloKill"]));
    expect((await gameOne()).lines).not.toEqual(expect.arrayContaining(["steal"]));
    await t.run((ctx) => ctx.db.patch(series, { endedAt: Date.now() - 4 * MS_PER_HOUR }));
    // Final: +1 a solo kill and +1 a steal (spec/05), each line in once a time.
    expect(await gameOne()).toMatchObject({ points: 5 + 2 + 1 });
    expect((await gameOne()).lines.filter((line) => line === "soloKill" || line === "steal")).toEqual(["soloKill", "soloKill", "steal"]);
  });

  test("a week still to come, one the season hasn't and a season not stored have none", async () => {
    const { t, season } = await world();
    await patchGameweek(t, season, 2, { deadline: Date.now() + MS_PER_DAY });
    expect(await t.query(playedGames, { ...LCK, gameweek: 2 })).toBeNull();
    expect(await t.query(playedGames, { ...LCK, gameweek: 99 })).toBeNull();
    expect(await t.query(playedGames, { ...LCK, year: 1999, gameweek: 1 })).toBeNull();
  });
});

describe("the manager's own week (#515)", () => {
  afterEach(() => vi.unstubAllEnvs());
  /** The sim's clock at `at`, so gameweeks 1 and 2 are the ones a test says. */
  const clockAt = async (t: T, at: number) => {
    vi.stubEnv(SIM_SETTING, "true");
    await t.run((ctx) => ctx.db.insert("simClock", { now: at }));
  };
  const mine = (t: T, gameweek?: number) => signedInAs(t, "Ace").query(myWeekPoints, { ...LCK, gameweek });

  test("the squad, Captain and hits as they stood, the latest week first", async () => {
    const { t, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await fourTransfers(t, ace, 2);
    await clockAt(t, OE_GAME_1.startedAt + MS_PER_DAY);
    const read = (await mine(t))!;
    expect(read).toMatchObject({ teamName: "Ace", weeks: { first: 1, latest: 2 }, week: { gameweek: 2, split: 1, armband: { captain: "Clozer" }, buff: null } });
    expect(read.week!.hits).toBeGreaterThan(0);
    const before = (await mine(t, 1))!.week!;
    expect(before).toMatchObject({ gameweek: 1, hits: 0 });
    expect(before.squad.starters.map(({ slot, pick }) => [slot, pick.id])).toContainEqual(["flex", "Ucal"]);
    expect(before.names).toContainEqual({ key: "player:Clozer", name: "Clozer" });
  });

  test("no week before the team's first deadline, and none for an address outside its weeks", async () => {
    const { t, entry } = await world();
    await entry("Ace", BRO_SQUAD, 2);
    await clockAt(t, OE_GAME_1.startedAt);
    expect(await mine(t)).toMatchObject({ weeks: null, week: null });
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").first())!._id, { now: OE_GAME_1.startedAt + MS_PER_DAY }));
    expect(await mine(t)).toMatchObject({ weeks: { first: 2, latest: 2 }, week: { gameweek: 2 } });
    expect(await mine(t, 1)).toMatchObject({ weeks: { first: 2, latest: 2 }, week: null });
  });

  test("#1059: the week the region is playing, whoever's team it is, the season's first before its first deadline, and none once the manager has a week", async () => {
    const { t, entry } = await world();
    await entry("Ace", BRO_SQUAD, 2);
    await clockAt(t, OE_GAME_1.startedAt - 2 * MS_PER_HOUR);
    expect(await mine(t)).toMatchObject({ week: null, playing: { gameweek: 1, split: 1, rules: { bestGames: expect.any(Number) } } });
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").first())!._id, { now: OE_GAME_1.startedAt }));
    expect(await mine(t)).toMatchObject({ week: null, playing: { gameweek: 1 } });
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").first())!._id, { now: OE_GAME_1.startedAt + MS_PER_DAY }));
    expect(await mine(t)).toMatchObject({ week: { gameweek: 2 }, playing: null });
  });

  test("nobody signed in is refused, and an account with no team has no week", async () => {
    const { t } = await world();
    await expect(t.query(myWeekPoints, LCK)).rejects.toThrow("signedOut");
    expect(await mine(t)).toBeNull();
  });
});
