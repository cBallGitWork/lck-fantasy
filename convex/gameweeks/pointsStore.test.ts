import { afterEach, describe, expect, test, vi } from "vitest";
import { SIM_SETTING } from "../admin/clock";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { DRX, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { ENTRIES_PER_PAGE, storedGameweek } from "./pointsStore";
import { BRO_SQUAD, KRX_OE_ID, settleAll, T1_SQUAD, fourTransfers, world, type Row } from "./pointsStore.fixture";
import { changeKeptSettings, patchGameweek } from "./gameweek.setup";
import { LCK_2027, type SeasonFile } from "../world/season";
import { BENCH_BOOST } from "../world/season.fixture";
import { lckOeId, storeTeam } from "../world/teams.fixture";
import { SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

const store = internal.gameweeks.pointsStore;
type T = Awaited<ReturnType<typeof world>>["t"];

/** A 2-0 forfeit to the first of `teams`, due to start in gameweek 1. */
const forfeit = (t: T, teams: Id<"teams">[]) =>
  t.run((ctx) => {
    const at = OE_GAME_1.startedAt + 6 * MS_PER_HOUR;
    return ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score: [2, 0], endedAt: at, settledStatsIn: true, waiting: [] });
  });

describe("a series' points from stored games (#503)", () => {
  test("each pick's game points and series points, a coach matched by its team's code", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    const of = (handle: string) => week.mine!.picks.find((one) => (one.pick.handle ?? one.pick.team) === handle)!;
    // Morgan, top: 5/0/6 ahead at 15 is 2 + 1 + 1 + 1 = 5; 1/2/3 is 0; 4/4/7 ahead is 2 + 1 − 1 + 1 = 3.
    // His best 2, 5 and 3, make 8.
    expect(of("Morgan").series).toMatchObject([{ games: [5, 0, 3], points: 8 }]);
    // BRION's coach: game 1's first tower, most drakes and most barons, 3; the series lost, −1.
    expect(of("BRO")).toMatchObject({ pick: { team: "BRO", role: "coach" }, series: [{ games: [3, 0, 0], points: 2 }], points: 2 });
    // KRX's Ucal, by the role he played: 0/4/1 at mid is −1.
    expect(of("Ucal").series).toMatchObject([{ games: [-1, 4, 5], points: 9 }]);
    // Clozer, Captain: 6 ×1.5 is 9, so the week is the starters' 45 and 3 more.
    expect(week.mine!.total).toBe(48);
  });

  test("a player bought before he moved team scores his new team's games (#663)", async () => {
    const { t, season, entry } = await world();
    // Morgan stored as T1's, bought before he moved to BRION.
    const cy = await entry("Cy", BRO_SQUAD.map((row): Row => (row[3] === "Morgan" ? ["top", "T1", "top", "Morgan"] : row)));
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: cy });
    expect(week.mine!.picks.find((one) => one.pick.handle === "Morgan")!.series).toMatchObject([{ games: [5, 0, 3], points: 8 }]);
  });

  test("a player renamed in the next day's file still scores for the squads holding him (Craig, 8 Dec 2026, #685)", async () => {
    const { t, season, entry } = await world();
    const renamed = OE_FIXTURE_ROWS.map((row) => (row.playername === "Clozer" ? { ...row, playername: "ClozerNew" } : row));
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows: renamed, league: OE_FIXTURE_LEAGUE });
    await settleAll(t);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: await entry("Ace", BRO_SQUAD) });
    expect(week.mine!.picks.find((one) => one.pick.handle === "Clozer")!.points).toBeGreaterThan(0);
    expect(week.mine!.total).toBe(48);
  });

  test("a pick nobody stored a game for has no series and no points", async () => {
    const { t, season, entry } = await world();
    const bea = await entry("Bea", T1_SQUAD);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: bea });
    expect(week.mine!.picks.find((one) => one.pick.handle === "Faker")).toMatchObject({ series: [], points: 0 });
  });

  test("the scoring table is the gameweek's data: a line's value changed, the stored games score by it", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const before = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    await changeKeptSettings(t, season, 1, (settings) => ({ ...settings, scoring: { ...settings.scoring, player: { ...settings.scoring.player, deathless: { on: true, points: 4 } } } }));
    const after = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    const morgan = (week: typeof before) => week.mine!.picks.find((one) => one.pick.handle === "Morgan")!.points;
    // Morgan's game 1 was deathless: 3 more points.
    expect(morgan(after)).toBe(morgan(before) + 3);
  });

  test("a team in the series with no code in data is said so", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await t.run(async (ctx) => {
      const krx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", KRX_OE_ID)).unique())!;
      await ctx.db.patch(krx._id, { oeId: "oe:team:in-no-competition" });
    });
    await expect(t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).rejects.toThrow("has no code in data");
  });
});

describe("the other region's week, played at the same time, stays out of this one's (spec/10, spec/16)", () => {
  /** `world` with Ace in it, and the LEC's G2 and Fnatic stored. */
  async function withLec() {
    const stored = await world();
    const { t, season, entry } = stored;
    const ace = await entry("Ace", BRO_SQUAD);
    const lec = await t.run(async (ctx) => [await storeTeam(ctx, "G2"), await storeTeam(ctx, "FNC", "Fnatic")] as const);
    return { ...stored, lec, week: () => t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace }) };
  }

  test("its series", async () => {
    const { t, series, lec: [g2, fnc], week } = await withLec();
    const before = await week();
    // BRION v DRX's game 1 again, as G2 v Fnatic's only game.
    await t.run(async (ctx) => {
      const { gameNumber, startedAt, patch, lengthSeconds, complete, blue, red } = (await ctx.db.get((await ctx.db.get(series))!.firstGame!))!;
      const firstGame = await ctx.db.insert("games", {
        oeId: "oe-g2-fnc", pair: [g2, fnc].sort().join(), winner: g2, blue: { ...blue, team: g2 }, red: { ...red, team: fnc }, gameNumber, startedAt, patch, lengthSeconds, complete,
      });
      const theirs = await ctx.db.insert("series", { firstGame, teams: [g2, fnc], score: [1, 0], endedAt: startedAt + 1, settledStatsIn: true, waiting: [] });
      await ctx.db.patch(firstGame, { series: theirs });
    });
    expect(await week()).toEqual(before);
  });

  test("its forfeits", async () => {
    const { t, lec, week } = await withLec();
    const before = await week();
    await forfeit(t, [...lec]);
    expect(await week()).toEqual(before);
  });
});

/** data/lck's season loaded again with `change` made to its settings, gameweeks 1 and 2 at `world`'s
 *  deadlines, both passed. */
async function reloaded(t: T, change: (settings: SeasonFile["settings"]) => void) {
  const data = structuredClone(LCK_2027);
  change(data.settings);
  data.gameweeks[0]!.deadline = new Date(OE_GAME_1.startedAt - MS_PER_HOUR).toISOString();
  data.gameweeks[1]!.deadline = new Date(OE_GAME_1.startedAt + MS_PER_DAY).toISOString();
  await t.mutation(internal.world.season.loadSeason, { data });
}

describe("a closed gameweek keeps the settings it ran under (spec/10, Stages and their settings)", () => {
  test("the hit changed from −6 to −4 after gameweek 2 closes: its points don't move", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    // Four transfers in gameweek 2, after gameweek 1's unlimited: 3 free and one hit.
    await fourTransfers(t, ace, 2);
    const week2 = () => t.action(store.weekPointsOf, { season, gameweek: 2, entry: ace });
    // Nobody plays in gameweek 2: the hit alone.
    expect((await week2()).mine!.total).toBe(-6);
    await reloaded(t, (settings) => {
      settings.transfers.hitPoints = 4;
    });
    expect((await week2()).mine!.total).toBe(-6);
  });

  test("a scoring line changed after gameweek 1 closes: its points don't move", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const before = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    await reloaded(t, (settings) => {
      settings.scoring.player.deathless = { on: true, points: 4 };
    });
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).toEqual(before);
  });
});

describe("the Series line from stored games (spec/12, Series page)", () => {
  test("You is your starters' and coach's plain points from the series; the Average is over every scoring manager", async () => {
    const { t, season, series, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await entry("Bea", T1_SQUAD);
    await entry("Cal", BRO_SQUAD, 2);
    // Morgan 8, HamBak 5, Clozer 6 with no ×1.5, Hype 8, Pollu 7, Ucal 9 and the coach 2: 45. Bea
    // has nobody in it, 0; Cal joins in gameweek 2 and is left out: 45 / 2 rounds down to 22.
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toEqual({ you: 45, average: 22 });
  });

  test("Bench Boost: the bench's plain points count too (Craig, 28 Nov 2026)", async () => {
    const { t, season, series, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD, 1, BENCH_BOOST.name);
    // Rich 4 and Sponge 2 on the bench.
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toMatchObject({ you: 51 });
  });

  test("a sub's points count once the week is final, not while it is live (spec/12, Series page)", async () => {
    const { t, season, series, entry } = await world();
    // T1's Doran, with no game, at top in Morgan's place.
    const ace = await entry("Ace", BRO_SQUAD.map((row): Row => (row[0] === "top" ? ["top", "T1", "top", "Doran"] : row)));
    const youWhen = async (state: "live" | "final") => {
      await patchGameweek(t, season, 1, { state });
      return (await t.action(store.seriesLineOf, { season, series, entry: ace })).you;
    };
    // The 45 less Morgan's 8; Rich, off the bench for Doran, adds 4 at the week's end.
    expect(await youWhen("live")).toBe(37);
    expect(await youWhen("final")).toBe(41);
  });

  test("a forfeited series has its line too: the coach's win and nothing else (spec/05, #661)", async () => {
    const { t, season, series, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const teams = await t.run(async (ctx) => (await ctx.db.get(series))!.teams);
    const bro = await t.run(async (ctx) => (await ctx.db.query("teams").collect()).find((team) => team.oeId === lckOeId("BRO"))!._id);
    const given = await forfeit(t, [bro, teams.find((team) => team !== bro)!]);
    expect((await t.action(store.seriesLineOf, { season, series: given, entry: ace })).you).toBe(3);
  });

  test("signed out, or before your team scores, the Average alone", async () => {
    const { t, season, series, entry } = await world();
    await entry("Ace", BRO_SQUAD);
    const cal = await entry("Cal", BRO_SQUAD, 2);
    expect(await t.action(store.seriesLineOf, { season, series })).toEqual({ you: null, average: 45 });
    expect(await t.action(store.seriesLineOf, { season, series, entry: cal })).toEqual({ you: null, average: 45 });
  });
});

describe("Points' week Average and average Captain (spec/12, Points; Craig, 30 Nov 2026)", () => {
  /** BRO's, Hype the second Captain under Double Captain. */
  const twoCaptains = BRO_SQUAD.map((row): Row => (row[3] === "Hype" ? ["bot", "BRO", "bot", "Hype", true] : row));

  test("over every manager whose team scores that week, a late joiner left out and one with nobody playing as 0", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await entry("Bea", T1_SQUAD);
    await entry("Cal", BRO_SQUAD, 2);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    // Ace 48 and Bea 0: 24. Captains: Clozer's 6 ×1.5 is 9, Faker played no game, 0: 4.
    expect(week).toMatchObject({ average: 24, captain: 4 });
  });

  test("a manager with no team saved for a new split is left out, his week 0 (spec/03, Between the splits)", async () => {
    const { t, season, entry } = await world();
    // The series falls in gameweek 2, Split 2's first.
    await patchGameweek(t, season, 1, { deadline: OE_GAME_1.startedAt - MS_PER_DAY });
    await patchGameweek(t, season, 2, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR, split: 2 });
    await patchGameweek(t, season, 3, { deadline: OE_GAME_1.startedAt + MS_PER_DAY });
    await entry("Ace", BRO_SQUAD, 2);
    const bea = await entry("Bea", BRO_SQUAD);
    // Ace's 48 alone: with Bea's 0 counted it would be 24.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 2, entry: bea })).toMatchObject({ average: 48, captain: 9, mine: null });
  });

  test("under Double Captain only the first Captain counts towards the average Captain, at ×2 (Craig, 8 Dec 2026)", async () => {
    const { t, season, entry } = await world();
    await entry("Ace", twoCaptains, 1, "Double Captain");
    // Clozer, stored first, 6 ×2 is 12; Hype's 8 is left out.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1 })).toMatchObject({ captain: 12 });
  });

  test("each manager's Captain at his own multiplier: Double Captain's ×2 beside a normal week's ×1.5", async () => {
    const { t, season, entry } = await world();
    await entry("Ace", twoCaptains, 1, "Double Captain");
    await entry("Bea", BRO_SQUAD);
    // Ace's Clozer 6 ×2 is 12, Bea's 6 ×1.5 is 9: 21 / 2 rounds down to 10.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1 })).toMatchObject({ captain: 10 });
  });

  test("before anyone has scored, the Average and the average Captain are null, a dash (Craig, 9 Dec 2026)", async () => {
    const { t, season, entry } = await world();
    await entry("Ace", BRO_SQUAD);
    // Gameweek 2 has no games stored yet.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 2 })).toMatchObject({ average: null, captain: null });
  });

  test("no entry, no breakdown", async () => {
    const { t, season } = await world();
    expect((await t.action(store.weekPointsOf, { season, gameweek: 1 })).mine).toBeNull();
  });
});

describe("the sim scores only what its clock has played (spec/15, The clock)", () => {
  afterEach(() => vi.unstubAllEnvs());

  /** `world` on the sim, every game loaded up front: BRION v DRX, and the two again 12 hours later, both in gameweek 1. */
  async function simWorld() {
    const stored = await world();
    const { t, season } = stored;
    // Still in play, or the later series would come too late for it.
    await patchGameweek(t, season, 1, { state: "live" });
    const later = OE_FIXTURE_ROWS.map((row) => ({
      ...row,
      gameid: `${row.gameid}-later`,
      teamid: row.teamid === DRX ? KRX_OE_ID : row.teamid!,
      date: new Date(Date.parse(`${row.date}Z`) + 12 * MS_PER_HOUR).toISOString().slice(0, 19).replace("T", " "),
    }));
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows: later, league: OE_FIXTURE_LEAGUE });
    await settleAll(t);
    const ends = await t.run(async (ctx) => (await ctx.db.query("series").collect()).map((series) => series.endedAt));
    vi.stubEnv(SIM_SETTING, "true");
    return { ...stored, ends, clockAt: (at: number) => t.mutation(internal.admin.clock.startSimClock, { at }) };
  }

  test("a week's games still to come score nothing; each series counts once it is final by the clock", async () => {
    const { t, season, entry, ends, clockAt } = await simWorld();
    const ace = await entry("Ace", BRO_SQUAD);
    const week = () => t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    const morgans = async () => (await week()).mine!.picks.find((one) => one.pick.handle === "Morgan")!.series.length;
    await clockAt(OE_GAME_1.startedAt - 1);
    expect(await week()).toMatchObject({ average: null, captain: null, mine: { total: 0 } });
    await clockAt(ends[0]! + SPEC_FINAL_AFTER_MS - 1);
    expect(await week()).toMatchObject({ average: null, captain: null, mine: { total: 0 } });
    await clockAt(ends[0]! + SPEC_FINAL_AFTER_MS);
    expect(await morgans()).toBe(1);
    expect(await week()).toMatchObject({ average: 48, mine: { total: 48 } });
    // The week over, both series count: a finished week scores every game in it.
    await clockAt(OE_GAME_1.startedAt + 2 * MS_PER_DAY);
    expect(await morgans()).toBe(2);
    expect(await week()).toMatchObject({ average: 96, mine: { total: 96 } });
  });

  test("a week whose deadline is still to come has no games", async () => {
    const { t, season, clockAt } = await simWorld();
    await clockAt(OE_GAME_1.startedAt - 2 * MS_PER_HOUR);
    expect(await t.query(store.weekPointsPage, { season, gameweek: 1, paginationOpts: { cursor: null, numItems: 1 } })).toMatchObject({ played: false });
  });
});

describe("one read for every manager (Convex's per-function read limit)", () => {
  /** `ctx` with its reads of the season row, of its gameweeks and of games counted. */
  function counted(ctx: QueryCtx, season: Id<"seasons">) {
    const reads = { season: 0, gameweeks: 0, games: 0 };
    const db = new Proxy(ctx.db, {
      get(target, prop) {
        if (prop === "get") {
          return (...args: unknown[]) => {
            if (args.includes(season)) reads.season++;
            return (target.get as (...a: unknown[]) => unknown)(...args);
          };
        }
        if (prop === "query") {
          return (table: "gameweeks" | "games") => {
            if (table === "gameweeks" || table === "games") reads[table]++;
            return target.query(table);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return { ctx: { ...ctx, db } as QueryCtx, reads };
  }

  test("the season and its gameweeks are read as often for ten managers as for one", async () => {
    const { t, season, entry } = await world();
    const reads = () =>
      t.run(async (ctx) => {
        const watched = counted(ctx, season);
        await storedGameweek(watched.ctx, season, 1, { cursor: null, numItems: ENTRIES_PER_PAGE });
        return watched.reads;
      });
    await entry("Ace", BRO_SQUAD);
    const one = await reads();
    for (let i = 0; i < 9; i++) await entry(`Manager ${i}`, T1_SQUAD);
    expect(await reads()).toEqual(one);
  });

  test("a week's games are read once; a series run past the next deadline is read again, whole", async () => {
    const { t, season } = await world();
    const read = () =>
      t.run(async (ctx) => {
        const watched = counted(ctx, season);
        const { series } = await storedGameweek(watched.ctx, season, 1, { cursor: null, numItems: ENTRIES_PER_PAGE });
        return { reads: watched.reads, series: series.map(({ id, picks }) => ({ id, picks: [...picks] })) };
      });
    const inWeek = await read();
    expect(inWeek.reads).toEqual({ season: 1, gameweeks: 1, games: 1 });
    // Gameweek 2's deadline moved to between game 1 and game 2.
    await patchGameweek(t, season, 2, { deadline: OE_GAME_1.startedAt + 1 });
    const past = await read();
    expect(past.reads.games).toBe(2);
    expect(past.series).toEqual(inWeek.series);
  });

  test("past one page of managers, the averages count every page and yours is found on the last", async () => {
    const { t, season, series, entry } = await world();
    for (let i = 0; i < ENTRIES_PER_PAGE; i++) await entry(`Manager ${i}`, T1_SQUAD);
    const ace = await entry("Ace", BRO_SQUAD);
    const managers = ENTRIES_PER_PAGE + 1;
    const first = await t.query(store.weekPointsPage, { season, gameweek: 1, entry: ace, paginationOpts: { cursor: null, numItems: ENTRIES_PER_PAGE } });
    expect(first).toMatchObject({ isDone: false, mine: null });
    // Ace's 48 and a page of T1 managers' 0; Clozer's 9 as Captain the only Captain's points.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).toMatchObject({
      average: Math.floor(48 / managers),
      captain: Math.floor(9 / managers),
      mine: { total: 48 },
    });
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toEqual({ you: 45, average: Math.floor(45 / managers) });
  });
});

