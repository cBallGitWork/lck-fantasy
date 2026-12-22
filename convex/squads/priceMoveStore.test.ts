import { afterEach, describe, expect, test, vi } from "vitest";
import { WON_PER_M } from "../../shared/money";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { SIM_SETTING } from "../admin/clock";
import { DRX, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { newEntry, world, type T } from "../leagues/store.setup";
import { ENTRIES_PER_PAGE, gameweekSeriesPoints } from "../gameweeks/pointsStore";
import type * as PointsStore from "../gameweeks/pointsStore";
import { MADE_UP_2027 } from "../world/season.fixture";
import { fullStrengthLine } from "./squads.fixture";
import { latestPicks } from "./storedWeek";
import type * as StoredWeek from "./storedWeek";
import { lckOeId } from "../world/teams.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

// Each read counted by the function run it is in, its `ctx`: convex-test enforces none of Convex's limits.
vi.mock("../gameweeks/pointsStore", async (real) => {
  const store = await real<typeof PointsStore>();
  return { ...store, gameweekSeriesPoints: vi.fn(store.gameweekSeriesPoints) };
});
vi.mock("./storedWeek", async (real) => {
  const store = await real<typeof StoredWeek>();
  return { ...store, latestPicks: vi.fn(store.latestPicks) };
});

const movePrices = internal.squads.priceMoveStore.movePrices;
const m = (x: number) => Math.round(x * WON_PER_M);
const FIRST = MADE_UP_2027.prices[0]!.picks;
const PRICE_LINES = [fullStrengthLine(1)];
/** A price row's pick by handle, or a coach by its team's code. */
const pick = (name: string) => FIRST.find((p) => p.handle === name || (p.role === "coach" && p.team === name))!;

/** Gameweeks 1 to 3's deadlines an hour ago and split 1's line stored, `managers` entries, and their
 *  squads saved at gameweek 1. */
async function season(managers: number, squad: string[]) {
  const { t, t1, lck } = await world();
  await t.run(async (ctx) => {
    await ctx.db.patch(lck, { priceLines: PRICE_LINES });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number <= 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() - MS_PER_HOUR });
  });
  const entries: Id<"entries">[] = [];
  for (let i = 0; i < managers; i++) entries.push(await newEntry(t, `Team ${i}`, "KR", t1, lck));
  for (const entry of entries) await save(t, entry, 1, squad);
  return { t, t1, lck, entries };
}

/** BRION v DRX stored as gameweek 1's series, DRX's team as KRX's; gameweeks 2 and 3 a day and two
 *  after, with no series. */
async function seasonWithGames() {
  const { t, lck } = await season(0, []);
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  await t.run(async (ctx) => {
    const drx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", DRX)).unique())!;
    await ctx.db.patch(drx._id, { oeId: lckOeId("KRX") });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) {
      if (gameweek.number <= 3) await ctx.db.patch(gameweek._id, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR + (gameweek.number - 1) * MS_PER_DAY });
    }
  });
  return { t, lck };
}

/** An entry's squad saved for a gameweek. */
const save = (t: T, entry: Id<"entries">, gameweek: number, names: string[]) =>
  t.run(async (ctx) => {
    for (const name of names) {
      const { won, ...priced } = pick(name);
      await ctx.db.insert("picks", { entry, gameweek, slot: "bench", ...priced, captain: false, buyPrice: won });
    }
  });

/** The prices stored from a gameweek, by handle or coach's team. */
async function storedFrom(t: T, lck: Id<"seasons">, gameweek: number) {
  const rows = await t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", gameweek)).collect());
  return new Map(rows.map((row) => [row.handle ?? row.team, row.won]));
}

const move = (t: T, lck: Id<"seasons">, gameweek: number) => t.action(movePrices, { season: lck, gameweeks: [gameweek] });

/** How many of `reads` the function run that made the most made. */
const mostInOneRun = (reads: { mock: { calls: unknown[][] } }) => {
  const runs = new Map<unknown, number>();
  for (const [ctx] of reads.mock.calls) runs.set(ctx, (runs.get(ctx) ?? 0) + 1);
  return Math.max(...runs.values());
};

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("each deadline's price move stored (spec/02, Price moves)", () => {
  test("transfers since the last deadline move a pick a step, stored from the next gameweek", async () => {
    const { t, lck, entries } = await season(20, ["Chovy", "T1"]);
    for (const entry of entries.slice(0, 2)) await save(t, entry, 2, ["Faker", "GEN"]);
    for (const entry of entries.slice(2)) await save(t, entry, 2, ["Chovy", "T1"]);
    expect(await move(t, lck, 2)).toMatchObject({ moved: expect.any(Number) });
    const next = await storedFrom(t, lck, 3);
    expect(next.get("Faker")).toBe(pick("Faker").won + m(0.2));
    expect(next.get("Chovy")).toBe(pick("Chovy").won - m(0.2));
    expect(next.get("GEN")).toBe(pick("GEN").won + m(0.2));
    expect(next.get("T1")).toBe(pick("T1").won - m(0.2));
  });

  test("a new squad counts as owners, not transfers in; one nobody owns before his first series holds", async () => {
    const { t, t1, lck, entries } = await season(1, ["Chovy"]);
    await save(t, entries[0]!, 2, ["Chovy"]);
    const late = await newEntry(t, "Late", "KR", t1, lck);
    await save(t, late, 2, ["Ruler"]);
    await move(t, lck, 2);
    const next = await storedFrom(t, lck, 3);
    expect(next.has("Chovy")).toBe(false);
    expect(next.has("Ruler")).toBe(false);
    // TR-153: owned by nobody, but no series yet, so no low-ownership step (Craig, 8 Dec 2026).
    expect(next.has("Faker")).toBe(false);
  });

  test("a player signed mid-split, priced from the next gameweek, doesn't stop the move; a moved row keeps its academy mark", async () => {
    const { t, lck, entries } = await season(20, ["Chovy"]);
    for (const entry of entries.slice(0, 2)) await save(t, entry, 2, ["Ruler"]);
    for (const entry of entries.slice(2)) await save(t, entry, 2, ["Chovy"]);
    await t.run(async (ctx) => {
      const ruler = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Ruler")!;
      await ctx.db.patch(ruler._id, { academy: true });
      await ctx.db.insert("prices", { season: lck, fromGameweek: 3, team: "GEN", role: "mid", handle: "Rookie", won: m(5) });
    });
    await move(t, lck, 2);
    const rows = await t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", 3)).collect());
    expect(rows.find((row) => row.handle === "Ruler")).toMatchObject({ won: pick("Ruler").won + m(0.2), academy: true, setBy: "move" });
    expect(rows.find((row) => row.handle === "Rookie")).toMatchObject({ won: m(5) });
  });

  test("an academy player falls to the academy price, below the first-team floor (spec/02, Price moves)", async () => {
    const { t, lck, entries } = await season(20, ["Ruler"]);
    for (const entry of entries) await save(t, entry, 2, ["Chovy"]);
    await t.run(async (ctx) => {
      const ruler = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Ruler")!;
      await ctx.db.patch(ruler._id, { academy: true, won: m(5.2) });
    });
    await move(t, lck, 2);
    expect((await storedFrom(t, lck, 3)).get("Ruler")).toBe(m(5));
  });

  test("form from stored games, on the split's line, moves a pick who played last week; a coach on its own", async () => {
    const { t, lck } = await seasonWithGames();
    await move(t, lck, 2);
    const next = await storedFrom(t, lck, 3);
    // Clozer, priced ₩5m, scores far above it on a line where 10 a series on a full-strength team is the top.
    expect(next.get("Clozer")).toBe(pick("Clozer").won + m(0.2));
    expect(next.get("BRO")).toBe(pick("BRO").won + m(0.2));
    // Nobody owns anyone, so a pick with no series doesn't move.
    expect(next.has("Faker")).toBe(false);
  });

  test("a week with no series: form, reaching back to his last, doesn't move him", async () => {
    const { t, lck } = await seasonWithGames();
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 4) await ctx.db.patch(gameweek._id, { deadline: OE_GAME_1.startedAt + 3 * MS_PER_DAY });
    });
    // The split's last deadline is gameweek 4, so gameweek 3 still moves; Clozer played only in gameweek 1.
    expect(await move(t, lck, 3)).toEqual({ moved: 0 });
  });

  test("a later split's price row, already stored with a player's next team, leaves his team as it is", async () => {
    const { t, lck, entries } = await season(20, ["Chovy"]);
    for (const entry of entries) await save(t, entry, 2, ["Faker"]);
    const { won, ...faker } = pick("Faker");
    await t.run((ctx) => ctx.db.insert("prices", { season: lck, fromGameweek: 5, ...faker, team: "GEN", won, academy: true }));
    await move(t, lck, 2);
    const rows = await t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", 3)).collect());
    const moved = rows.find((row) => row.handle === "Faker")!;
    expect(moved).toMatchObject({ team: "T1", won: won + m(0.2) });
    expect(moved.academy).toBeUndefined();
  });

  test("one run moves each deadline in turn, the next once the one before is stored", async () => {
    vi.useFakeTimers();
    const { t, lck, entries } = await season(20, ["Chovy"]);
    for (const entry of entries.slice(0, 2)) await save(t, entry, 2, ["Faker"]);
    for (const entry of entries.slice(2)) await save(t, entry, 2, ["Chovy"]);
    for (const entry of entries.slice(2, 4)) await save(t, entry, 3, ["Faker"]);
    await t.action(movePrices, { season: lck, gameweeks: [2, 3] });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await storedFrom(t, lck, 3)).get("Faker")).toBe(pick("Faker").won + m(0.2));
    // Faker, bought by 10% of managers at both deadlines, rises at both: gameweek 3's move started from gameweek 2's.
    expect((await storedFrom(t, lck, 4)).get("Faker")).toBe(pick("Faker").won + m(0.4));
  });

  test("no move at a split's first deadline, nor its last, as the next split starts on fresh prices", async () => {
    const { t, lck } = await season(1, ["Chovy"]);
    expect(await move(t, lck, 1)).toEqual({ moved: null });
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 4) await ctx.db.patch(gameweek._id, { deadline: Date.now() - MS_PER_HOUR });
    });
    expect(await move(t, lck, 4)).toEqual({ moved: null });
    expect((await storedFrom(t, lck, 2)).size).toBe(0);
  });

  test("before the deadline, twice, or with no price line is a broken call, said so", async () => {
    const { t, lck } = await season(1, ["Chovy"]);
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() + MS_PER_HOUR });
    });
    await expect(move(t, lck, 3)).rejects.toThrow("hasn't passed");
    await move(t, lck, 2);
    await expect(move(t, lck, 2)).rejects.toThrow("already stored");
    await t.run((ctx) => ctx.db.patch(lck, { priceLines: undefined }));
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() - MS_PER_HOUR });
    });
    await expect(move(t, lck, 3)).rejects.toThrow("no price line");
  });
});

describe("the real site's deadline job (spec/02, Price moves; spec/03, After a deadline)", () => {
  const job = async (t: T) => {
    await t.mutation(internal.squads.priceMoveStore.moveDuePrices, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const moves = (t: T) => t.run((ctx) => ctx.db.query("priceMoves").collect());
  const priceAlerts = (t: T) => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).filter((alert) => alert.kind === "priceMove"));

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("moves prices at the latest passed deadline, once; an earlier one is never run late", async () => {
    vi.useFakeTimers();
    const { t, lck, entries } = await season(1, ["Chovy"]);
    await save(t, entries[0]!, 3, ["Faker"]);
    await job(t);
    await job(t);
    expect(await moves(t)).toMatchObject([{ season: lck, gameweek: 3, moved: expect.any(Number) }]);
    // Faker, bought for gameweek 3, rises a step from gameweek 4, for its transfers.
    expect((await storedFrom(t, lck, 4)).get("Faker")).toBe(pick("Faker").won + m(0.2));
    expect((await storedFrom(t, lck, 3)).size).toBe(0);
  });

  test("a move that can't run is one admin alert while it is open, and runs once it is fixed", async () => {
    vi.useFakeTimers();
    const { t, lck } = await season(1, ["Chovy"]);
    await t.run((ctx) => ctx.db.patch(lck, { priceLines: undefined }));
    await job(t);
    await job(t);
    expect(await moves(t)).toEqual([]);
    const alerts = await priceAlerts(t);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]!.message).toContain("each minute: Season");
    expect(alerts[0]!.message).toContain("no price line");
    await t.run((ctx) => ctx.db.patch(lck, { priceLines: PRICE_LINES }));
    await job(t);
    expect(await moves(t)).toMatchObject([{ gameweek: 3 }]);
  });

  test("a sim move that throws is an admin alert, as the moves after it wait for it", async () => {
    vi.useFakeTimers();
    vi.stubEnv(SIM_SETTING, "true");
    const { t, lck } = await season(1, ["Chovy"]);
    await t.mutation(internal.admin.clock.startSimClock, { at: Date.now() });
    await t.run((ctx) => ctx.db.patch(lck, { priceLines: undefined }));
    await expect(move(t, lck, 3)).rejects.toThrow("no price line");
    const [alert, ...more] = await priceAlerts(t);
    expect(more).toEqual([]);
    expect(alert!.message).toContain("the sim's later moves, points and test managers wait for it");
  });

  test("does nothing on the sim, whose presses move prices at each deadline they pass", async () => {
    vi.useFakeTimers();
    vi.stubEnv(SIM_SETTING, "true");
    const { t } = await season(1, ["Chovy"]);
    await job(t);
    expect(await moves(t)).toEqual([]);
  });
});

describe("the move inside Convex's per-function read limits", () => {
  const moveAtDeadline = internal.squads.priceMoveStore.moveAtDeadline;
  const runs = (t: T) => t.run((ctx) => ctx.db.query("priceMoves").collect());

  test("form reaches back week by week for a pick who has never played, no function reading two weeks", async () => {
    const { t, lck } = await seasonWithGames();
    await t.action(moveAtDeadline, { season: lck, gameweek: 3 });
    expect(await runs(t)).toMatchObject([{ gameweek: 3 }]);
    expect(vi.mocked(gameweekSeriesPoints).mock.calls.map((call) => call[3])).toEqual([2, 1]);
    expect(mostInOneRun(vi.mocked(gameweekSeriesPoints))).toBe(1);
  });

  test("past one page of managers, each page is a function of its own, and every manager is counted", async () => {
    const managers = ENTRIES_PER_PAGE + 1;
    const { t, lck, entries } = await season(managers, ["Chovy"]);
    // 5% of 101 managers is 5.05: five buyers on the first page aren't enough without the one on the last.
    for (const entry of [...entries.slice(0, 5), entries.at(-1)!]) await save(t, entry, 2, ["Chovy", "Faker"]);
    for (const entry of entries.slice(0, 5)) await save(t, entry, 2, ["Ruler"]);
    await t.action(moveAtDeadline, { season: lck, gameweek: 2 });
    const next = await storedFrom(t, lck, 3);
    expect(next.get("Faker")).toBe(pick("Faker").won + m(0.2));
    expect(next.has("Ruler")).toBe(false);
    // Each manager's squad at the deadline and at the one before.
    expect(vi.mocked(latestPicks)).toHaveBeenCalledTimes(2 * managers);
    expect(mostInOneRun(vi.mocked(latestPicks))).toBe(2 * ENTRIES_PER_PAGE);
  });
});
