// The sim's check on made-up managers and games (Craig, 19 Nov 2026, #401: build it now, run it on
// the sim's season once #399 and #400 land), and on a stored gameweek.
import { afterEach, describe, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import { seeded } from "../../shared/seeded";
import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { BRO_SQUAD, world } from "../gameweeks/pointsStore.fixture";
import { scoreWeek, type ManagerWeek, type PickSeries, type ScoringRules, type WeekGames } from "../gameweeks/weekPoints";
import { playerGame, SPEC_COACH_TABLE, SPEC_PLAYER_TABLE, SPEC_SERIES_RULES } from "../scoring/scoring.fixture";
import type { TeamGameStats } from "../scoring/game";
import type { PlayedBuff } from "../squads/buffs";
import { bdd, chovy, keria, lucid, ruler, validSquad, zeus } from "../squads/squads.fixture";
import { allPicks, pickKey, type Pick, type PlayerRole } from "../squads/squad";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK_2026_SIM } from "../world/simSeason";
import { rederiveWeek } from "./backtestScorer";
import { SIM_SETTING } from "./clock";
import { mismatchAlert, raiseMismatches, weekMismatches, type Mismatch } from "./seasonCheck";
import { TEST_MANAGER_STYLES } from "./testManagers";

const SETTINGS = LCK_2027.settings;
const RULES: ScoringRules = {
  player: SPEC_PLAYER_TABLE,
  coach: SPEC_COACH_TABLE,
  series: SPEC_SERIES_RULES,
  captainMultiplier: SETTINGS.carryMultiplier,
  hitPoints: SETTINGS.transfers.hitPoints,
};
const buffOf = (effect: PlayedBuff["effect"]): PlayedBuff => SETTINGS.buffs.find((buff) => buff.effect === effect)!;
const BUFFS = [null, { effect: "benchBoost" } satisfies PlayedBuff, buffOf("doubleCaptain"), buffOf("freeTransfers"), { effect: "coachMultiplier", multiplier: 3 } satisfies PlayedBuff];

const upTo = (random: () => number, n: number) => Math.floor(random() * (n + 1));

/** A made-up game for a pick: a player's stats, or his team's for the coach. */
function madeUpSeries(pick: Pick, random: () => number): PickSeries {
  const games = 2 + upTo(random, 1);
  if (pick.role === "coach") {
    const side = () => ({ drakes: upTo(random, 4), barons: upTo(random, 2), elders: upTo(random, 1) });
    const team = (): TeamGameStats => ({ won: random() < 0.5, lengthSeconds: 1300 + upTo(random, 1300), firstTower: random() < 0.5, ...side(), opponent: side() });
    return { games: Array.from({ length: games }, team), wonSeries: random() < 0.5 };
  }
  const role = pick.role as PlayerRole;
  return {
    games: Array.from({ length: games }, () =>
      playerGame({
        role,
        kills: upTo(random, 9),
        deaths: upTo(random, 7),
        assists: upTo(random, 16),
        goldLeadAt: random() < 0.1 ? null : upTo(random, 3000) - 1500,
        soloKills: upTo(random, 2),
        firstBlood: random() < 0.1,
        biggestMultikill: [0, 0, 0, 2, 3, 4, 5][upTo(random, 6)]!,
        steals: Number(random() < 0.05),
        won: random() < 0.5,
        lengthSeconds: 800 + upTo(random, 1800),
      }),
    ),
  };
}

/** A made-up manager's week: the valid squad, some picks sitting out, a random armband, buff and hits. */
function madeUpWeek(seed: number): { week: ManagerWeek; games: WeekGames } {
  const random = seeded(seed);
  const squad = validSquad();
  const games = new Map<string, PickSeries[]>();
  for (const pick of allPicks(squad)) {
    const series = random() < 0.2 ? 0 : 1 + upTo(random, 1);
    games.set(pickKey(pick), Array.from({ length: series }, () => madeUpSeries(pick, random)));
  }
  const players = squad.starters.filter((s) => s.slot !== "coach").map((s) => s.pick.id);
  const captain = players[upTo(random, players.length - 1)]!;
  const buff = BUFFS[upTo(random, BUFFS.length - 1)]!;
  const others = players.filter((id) => id !== captain);
  const secondCaptain = buff?.effect === "doubleCaptain" ? others[upTo(random, others.length - 1)] : undefined;
  const armband = secondCaptain === undefined ? { captain } : { captain, secondCaptain };
  return { week: { manager: `Manager ${seed}`, gameweek: 1 + (seed % 9), squad, armband, buff, hits: upTo(random, 1) }, games };
}

const series = (role: PlayerRole, ...kills: number[]): PickSeries => ({ games: kills.map((k) => playerGame({ role, kills: k, deaths: 1 })) });

describe("the backtest scorer re-derives the game's points", () => {
  test.each([["final", true], ["live, its subs still to make", false]])("500 made-up managers' weeks match exactly, each %s: totals, game points, the Captain's and the buff's shares", (_state, weekFinal) => {
    for (let seed = 1; seed <= 500; seed++) {
      const { week, games } = madeUpWeek(seed);
      expect(weekMismatches(week.manager, week.gameweek, scoreWeek(week, games, RULES, weekFinal), rederiveWeek(week, games, RULES, weekFinal))).toEqual([]);
    }
  });

  test("a week worked by hand: the Captain's multiplier, auto-subs, a hit", () => {
    // Chovy (Captain): a mid's kills over 3, so 2, 2 and 0; his best 2 make 4, ×1.5 makes 6. Keria:
    // a support's 2 kills, 1. Only they of the starters played: Bench 1 Bdd, a mid, takes the flex,
    // Bench 2 Lucid the jungle, 1 each. The hit costs 6.
    const games = new Map([
      [pickKey(chovy), [series("mid", 6, 6, 0)]],
      [pickKey(keria), [series("support", 2)]],
      [pickKey(bdd), [series("mid", 3)]],
      [pickKey(lucid), [series("jungle", 3)]],
    ]);
    const week: ManagerWeek = { manager: "Hand", gameweek: 3, squad: validSquad(), armband: { captain: chovy.id }, buff: null, hits: 1 };
    const score = scoreWeek(week, games, RULES, true);
    expect(score.gamePoints.get(pickKey(chovy))).toEqual([2, 2, 0]);
    expect(score.captainShare).toBe(2);
    expect(score.buffShare).toBe(0);
    expect(score.total).toBe(6 + 1 + 1 + 1 - 6);
    expect(weekMismatches("Hand", 3, score, rederiveWeek(week, games, RULES, true))).toEqual([]);
  });

  // spec/05-scoring.md, The Captain: taken once, on the Captain's points for the week (Craig, 8 Dec 2026).
  test("the Captain's ×1.5 is taken once on his week: 5 and 5 in two series make 10, so 15, not 7 + 7", () => {
    // A mid's 9 kills score 3 and 6 score 2: each series' best 2 make 5.
    const games = new Map([[pickKey(chovy), [series("mid", 9, 6), series("mid", 9, 6)]]]);
    const week: ManagerWeek = { manager: "Hand", gameweek: 3, squad: validSquad(), armband: { captain: chovy.id }, buff: null, hits: 0 };
    const score = scoreWeek(week, games, RULES, true);
    expect(score.total).toBe(15);
    expect(score.captainShare).toBe(5);
    expect(weekMismatches("Hand", 3, score, rederiveWeek(week, games, RULES, true))).toEqual([]);
  });
});

describe("a seeded mismatch is caught", () => {
  const { week, games } = madeUpWeek(7);
  const backtest = rederiveWeek(week, games, RULES, true);

  test("the game scoring the Captain ×2 gives a Captain's share and week total mismatch", () => {
    const captained = { ...week, armband: { captain: ruler.id }, buff: null };
    const withRuler = new Map([...games, [pickKey(ruler), [series("bot", 9, 9)]]]);
    const app = scoreWeek(captained, withRuler, { ...RULES, captainMultiplier: 2 }, true);
    const found = weekMismatches("Seeded", 1, app, rederiveWeek(captained, withRuler, RULES, true));
    expect(found.map((m) => m.part)).toEqual(["total", "captainShare"]);
    expect(found[1]).toMatchObject({ app: 6, backtest: 3 });
  });

  test("one game's points off by one gives one game points mismatch, named by pick and game", () => {
    const app = scoreWeek(week, games, RULES, true);
    const [pick, points] = [...app.gamePoints].find(([, list]) => list.length > 1)!;
    app.gamePoints.set(pick, points.map((p, i) => (i === 1 ? p + 1 : p)));
    const found = weekMismatches("Seeded", 2, app, backtest);
    expect(found).toEqual([{ manager: "Seeded", gameweek: 2, part: "gamePoints", pick, game: 2, app: points[1]! + 1, backtest: points[1] }]);
  });

  test("a game only one side has is a mismatch too", () => {
    const app = { ...scoreWeek(week, games, RULES, true), gamePoints: new Map(backtest.gamePoints) };
    app.gamePoints.set(pickKey(zeus), [...(backtest.gamePoints.get(pickKey(zeus)) ?? []), 4]);
    const found = weekMismatches("Seeded", 2, app, backtest);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ pick: pickKey(zeus), app: 4, backtest: null });
  });

  test("each mismatch is a points mismatch alert naming the manager, the gameweek and the pick", () => {
    expect(mismatchAlert({ manager: "Faker fan", gameweek: 3, part: "gamePoints", pick: "player:zeus", game: 2, app: 5, backtest: 6 }, LCK_2027)).toEqual({
      kind: "pointsMismatch",
      message: "Faker fan, Week 3: player:zeus game 2's game points 5 in the game, 6 in the backtest.",
      names: ["Faker fan", "Week 3", "player:zeus"],
    });
    expect(mismatchAlert({ manager: "Faker fan", gameweek: 3, part: "total", app: 47, backtest: 46 }, LCK_2027).message).toBe(
      "Faker fan, Week 3: week total 47 in the game, 46 in the backtest.",
    );
  });

  test("names the week as its managers read it, its split's own, and raises it once however often it is found (spec/10, Gameweeks; #1064)", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.simSeason.loadSimSeason, {});
    vi.unstubAllEnvs();
    const splitTwo = LCK_2026_SIM.gameweeks.find((gameweek) => gameweek.split === 2)!.number;
    expect(splitTwo).toBe(12);
    const found: Mismatch = { manager: "Faker fan", gameweek: splitTwo, part: "total", app: 47, backtest: 46 };
    const raise = () => t.run(async (ctx) => raiseMismatches(ctx, [found], (await ctx.db.query("seasons").first())!._id, { region: "Korea", timeZone: "Asia/Seoul" }));
    await raise();
    await raise();
    expect((await t.run((ctx) => ctx.db.query("alerts").collect())).map(({ message, names }) => ({ message, names }))).toEqual([
      { message: "Faker fan, Split 2 Week 1: week total 47 in the game, 46 in the backtest.", names: ["Faker fan", "Split 2 Week 1"] },
    ]);
  });
});

describe("the check on a stored gameweek, after each sim press", () => {
  const check = internal.admin.seasonCheck.checkGameweek;
  const store = internal.gameweeks.entryGameweeks.storeGameweekPoints;

  afterEach(() => vi.useRealTimers());

  /** BRION v DRX as gameweek 1, with Ace, a test manager on BRION's squad, and Bea, a real manager on the same. */
  async function stored() {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.entry("Bea", BRO_SQUAD);
    await w.t.run(async (ctx) => ctx.db.patch((await ctx.db.get(ace))!.manager, { testStyle: TEST_MANAGER_STYLES[0] }));
    return { ...w, ace };
  }
  const alerts = (t: Awaited<ReturnType<typeof stored>>["t"]) => t.run((ctx) => ctx.db.query("alerts").collect());

  test("a press's store hands on to the check, which checks each test manager only and finds nothing", async () => {
    const { t, season } = await stored();
    await patchGameweek(t, season, 1, { state: "live" });
    await t.run((ctx) => ctx.db.insert("priceMoves", { season, gameweek: 1, at: 0, moved: null }));
    await t.action(internal.gameweeks.finishWeek.playWeek, { season, gameweek: 1, then: { points: [], testManagers: false } });
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.map((job) => job.name)).toEqual(["admin/seasonCheck:checkGameweek"]);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await t.mutation(check, { season, gameweek: 1, cursor: null })).toEqual({ checked: 1, mismatches: 0, isDone: true });
    expect(await alerts(t)).toEqual([]);
  });

  test("a seeded mismatch, a stored total off by one, is caught: one alert, not one each press", async () => {
    const { t, season, ace } = await stored();
    await t.mutation(store, { season, gameweek: 1, cursor: null });
    await t.run(async (ctx) => {
      const row = (await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", ace).eq("gameweek", 1)).unique())!;
      await ctx.db.patch(row._id, { points: row.points + 1 });
    });
    expect(await t.mutation(check, { season, gameweek: 1, cursor: null })).toEqual({ checked: 1, mismatches: 1, isDone: true });
    expect(await t.mutation(check, { season, gameweek: 1, cursor: null })).toMatchObject({ mismatches: 1 });
    expect((await alerts(t)).map(({ kind, message, names }) => ({ kind, message, names }))).toEqual([
      { kind: "pointsMismatch", message: "Ace, Week 1: week total 49 in the game, 48 in the backtest.", names: ["Ace", "Week 1"] },
    ]);
  });

  test("a test manager with no stored row is a mismatch too", async () => {
    const { t, season } = await stored();
    expect(await t.mutation(check, { season, gameweek: 1, cursor: null })).toEqual({ checked: 1, mismatches: 1, isDone: true });
    expect((await alerts(t))[0]!.message).toBe("Ace, Week 1: week total missing in the game, 48 in the backtest.");
  });
});

describe("many mismatches at once (Convex's per-function read limit)", () => {
  afterEach(() => vi.useRealTimers());

  /** `ctx` with the alert rows its indexed reads return counted. */
  function counted(ctx: MutationCtx) {
    const read = { rows: 0 };
    const query = (table: "alerts") => ({
      withIndex: (...range: Parameters<ReturnType<typeof ctx.db.query<"alerts">>["withIndex"]>) => ({
        collect: async () => {
          const rows = await ctx.db.query(table).withIndex(...range).collect();
          read.rows += rows.length;
          return rows;
        },
      }),
    });
    const db = new Proxy(ctx.db, {
      get(target, prop) {
        // Every other table's reads go on as they are: the week's names read its gameweeks.
        if (prop === "query") return (table: Parameters<typeof ctx.db.query>[0]) => (table === "alerts" ? query(table) : ctx.db.query(table));
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return { ctx: { ...ctx, db } as MutationCtx, read };
  }

  test("300 mismatches read the day's alerts once: 300 rows, the first alone emails, and none again on the next check", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, {});
    const season = (await t.run((ctx) => ctx.db.query("seasons").first()))!._id;
    const mismatches = Array.from({ length: 300 }, (_, i): Mismatch => ({ manager: `Manager ${i}`, gameweek: 1, part: "total", app: 47, backtest: 46 }));
    const check = () =>
      t.run(async (ctx) => {
        const watched = counted(ctx);
        await raiseMismatches(watched.ctx, mismatches, season, { region: "Korea", timeZone: "Asia/Seoul" });
        return watched.read.rows;
      });
    // No alert is stored yet, so there is none to read.
    expect(await check()).toBe(0);
    const stored = () => t.run((ctx) => ctx.db.query("alerts").collect());
    expect((await stored()).map((row) => row.email)).toEqual(["pending", ...Array<undefined>(299).fill(undefined)]);
    await check();
    expect(await stored()).toHaveLength(300);
  });
});
