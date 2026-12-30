import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { scoringRulesOf } from "../gameweeks/weekPoints";
import { SPEC_COACH_TABLE, SPEC_PLAYER_TABLE, SPEC_SERIES_RULES } from "../scoring/scoring.fixture";
import { playerKey, type SquadSettings } from "../squads/squad";
import type { TransferSettings } from "../squads/transfers";
import { modules } from "../test.setup";
import { LCK_2027, requireSeason, type SeasonFile } from "./season";
import { marketAt } from "./markets";
import { LCK, openToAll } from "./season.fixture";

const season = internal.world.season;

/** data/lck's 2027 season loaded, and how to read it back. */
async function loaded(data?: SeasonFile) {
  const t = convexTest(schema, modules);
  await t.mutation(season.loadSeason, data === undefined ? {} : { data });
  const read = () => t.query(season.seasonOf, LCK);
  return { t, read };
}

const rowCounts = (t: ReturnType<typeof convexTest>) =>
  t.run(async (ctx) => {
    const counts: Record<string, number> = {};
    for (const table of ["competitions", "seasons", "gameweeks", "gameweekSettings", "prices"] as const) counts[table] = (await ctx.db.query(table).collect()).length;
    return counts;
  });

const priceOf = (prices: { handle?: string; team: string; role: string; won: number }[], handle: string) =>
  prices.find((p) => p.handle === handle)?.won;

describe("a season loaded from data/lck", () => {
  test("the LCK is a competition in KST, paid in won, its weeks from Monday, with a 2027 season of the LCK Cup and Split 1", async () => {
    const got = (await (await loaded()).read())!;
    expect(got.competition).toEqual({ name: "LCK", region: "Korea", timeZone: "Asia/Seoul", currency: "₩", weekStartsOn: "Monday" });
    expect(got.year).toBe(2027);
    expect(got.splits).toEqual([{ number: 1, name: "LCK Cup", closedTest: true }, { number: 2, name: "Split 1" }]);
    expect(got.madeUp).toBe(true);
  });

  test("its settings are the file's, in the shapes the rules take", async () => {
    const got = (await (await loaded()).read())!;
    expect(got.settings).toEqual(LCK_2027.settings);
    const squad: SquadSettings = got.settings.squad;
    const transfers: TransferSettings = got.settings.transfers;
    expect(squad.teamCap).toBe(2);
    expect(transfers.hitPoints).toBe(6);
    expect(got.settings.carryMultiplier).toBe(1.5);
    expect(got.settings.buffs.map((b) => [b.name, b.effect, b.multiplier, b.perSplit])).toEqual([
      ["Double Captain", "doubleCaptain", 2, 1],
      ["Remake", "freeTransfers", undefined, 1],
    ]);
  });

  test("its scoring table is spec/05's, read as the scoring reads it", async () => {
    const got = (await (await loaded()).read())!;
    expect(scoringRulesOf(got.settings)).toEqual({
      player: SPEC_PLAYER_TABLE,
      coach: SPEC_COACH_TABLE,
      series: SPEC_SERIES_RULES,
      captainMultiplier: 1.5,
      hitPoints: 6,
    });
  });

  test("a setting changed in the file is stored, never a value in code", async () => {
    const data = structuredClone(LCK_2027);
    data.settings.squad.teamCap = 3;
    data.settings.budget = 120_000_000;
    const got = (await (await loaded(data)).read())!;
    expect(got.settings.squad.teamCap).toBe(3);
    expect(got.settings.budget).toBe(120_000_000);
  });

  test("each player and each team's coach has a price in won from a gameweek", async () => {
    const got = (await (await loaded()).read())!;
    const first = LCK_2027.prices[0]!.picks;
    expect(got.prices).toHaveLength(first.length);
    expect(got.prices).toContainEqual({ team: "T1", role: "mid", handle: "Faker", fromGameweek: 1, won: priceOf(first, "Faker") });
    expect(got.prices).toContainEqual({ team: "T1", role: "coach", handle: undefined, fromGameweek: 1, won: first.find((p) => p.role === "coach" && p.team === "T1")!.won });
    expect(got.prices.filter((p) => p.role === "coach")).toHaveLength(10);
  });

  test("an academy player's stored price row carries his mark, so his price can fall to the academy floor (spec/02, Price moves)", async () => {
    const { t } = await loaded();
    const marked = await t.run(async (ctx) => (await ctx.db.query("prices").collect()).filter((row) => row.academy === true));
    expect(marked.length).toBeGreaterThan(0);
    expect(new Set(marked.map((row) => row.won))).toEqual(new Set([LCK_2027.settings.prices.academy]));
  });

  test("each gameweek has its number, split, UTC deadline, state and stage", async () => {
    const got = (await (await loaded()).read())!;
    expect(got.gameweeks).toEqual([
      { number: 1, split: 1, deadline: Date.UTC(2026, 11, 30, 7, 45), state: "final", stage: "Groups" },
      { number: 2, split: 1, deadline: Date.UTC(2027, 0, 6, 7, 45), state: "final", stage: "Groups" },
      { number: 3, split: 1, deadline: Date.UTC(2027, 0, 13, 7, 45), state: "final", stage: "Groups" },
      { number: 4, split: 1, deadline: Date.UTC(2027, 0, 20, 7, 45), state: "toCome", stage: "Groups" },
    ]);
  });

  test("a rerun updates in place: one price and one deadline change, nothing duplicates", async () => {
    const { t, read } = await loaded();
    const before = await rowCounts(t);
    const data = structuredClone(LCK_2027);
    const faker = data.prices[0]!.picks.find((p) => p.handle === "Faker")!;
    faker.won = 19_000_000;
    data.gameweeks[3]!.deadline = "2027-01-20T09:45:00Z";
    await t.mutation(season.loadSeason, { data });
    await t.mutation(season.loadSeason, { data });
    const got = (await read())!;
    expect(await rowCounts(t)).toEqual(before);
    expect(priceOf(got.prices, "Faker")).toBe(19_000_000);
    expect(priceOf(got.prices, "Chovy")).toBe(priceOf(LCK_2027.prices[0]!.picks, "Chovy"));
    expect(got.gameweeks[3]!.deadline).toBe(Date.UTC(2027, 0, 20, 9, 45));
    expect(got.gameweeks[2]!.deadline).toBe(Date.UTC(2027, 0, 13, 7, 45));
  });

  test("a setting changed takes from the next deadline: a passed gameweek keeps its own (spec/10, Stages and their settings)", async () => {
    const { t } = await loaded();
    await t.run(async (ctx) => {
      const first = (await ctx.db.query("gameweeks").withIndex("by_season").first())!;
      await ctx.db.patch(first._id, { deadline: Date.now() - 1 });
    });
    const data = structuredClone(LCK_2027);
    data.settings.transfers.hitPoints = 4;
    await t.mutation(season.loadSeason, { data });
    const hits = await t.run(async (ctx) => (await ctx.db.query("gameweekSettings").withIndex("by_gameweek").take(2)).map((row) => row.settings.transfers.hitPoints));
    expect(hits).toEqual([6, 4]);
  });

  test("the LCK moves week 4's first series from 5pm to 7pm KST: its deadline moves from 4:45pm to 6:45pm (SC-809, spec/10, Gameweeks)", async () => {
    const { t, read } = await loaded();
    const data = structuredClone(LCK_2027);
    data.gameweeks[3]!.deadline = "2027-01-20T09:45:00Z";
    await t.mutation(season.loadSeason, { data });
    expect((await read())!.gameweeks[3]!.deadline).toBe(Date.UTC(2027, 0, 20, 9, 45));
  });

  test("a week whose deadline has passed keeps it when its first series moves (SC-809, spec/10, Gameweeks)", async () => {
    const { t, read } = await loaded();
    const passed = Date.now() - 1;
    await t.run(async (ctx) => {
      const first = (await ctx.db.query("gameweeks").withIndex("by_season").first())!;
      await ctx.db.patch(first._id, { deadline: passed });
    });
    const data = structuredClone(LCK_2027);
    data.gameweeks[0]!.deadline = "2026-12-30T09:45:00Z";
    await t.mutation(season.loadSeason, { data });
    expect((await read())!.gameweeks[0]!.deadline).toBe(passed);
  });

  test("a reload never moves a final gameweek back to to come (SC-154, spec/10: a closed gameweek's points never move)", async () => {
    const { t, read } = await loaded();
    await t.run(async (ctx) => {
      const [, , third, fourth] = await ctx.db.query("gameweeks").withIndex("by_season").collect();
      await ctx.db.patch(third!._id, { state: "toCome" });
      await ctx.db.patch(fourth!._id, { state: "final" });
    });
    const data = structuredClone(LCK_2027);
    data.gameweeks[0]!.state = "toCome";
    data.gameweeks[2]!.state = "live";
    await t.mutation(season.loadSeason, { data });
    expect((await read())!.gameweeks.map((gw) => gw.state)).toEqual(["final", "final", "live", "final"]);
  });

  test("a season not loaded reads as none", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(season.seasonOf, LCK)).toBeNull();
  });
});

describe("the season file is the truth for prices (spec/02, First prices)", () => {
  const first = LCK_2027.prices[0]!.picks;
  const chovy = priceOf(first, "Chovy")!;
  /** The file without Faker's gameweek 1 price. */
  const withoutFaker = () => {
    const data = structuredClone(LCK_2027);
    data.prices[0]!.picks = data.prices[0]!.picks.filter((p) => p.handle !== "Faker");
    return data;
  };
  /** New Year's Day 2027: the file's gameweek 1 deadline has passed, and gameweek 2's transfers are open. */
  const playGameweek1 = () => vi.useFakeTimers({ now: Date.UTC(2027, 0, 1) });
  /** 1 Dec 2026: before the file's gameweek 1 deadline, so the season hasn't opened. */
  const beforeOpening = () => vi.useFakeTimers({ now: Date.UTC(2026, 11, 1) });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("reloaded before the season opens, a price row the file no longer has is removed", async () => {
    beforeOpening();
    const { t, read } = await loaded();
    await t.mutation(season.loadSeason, { data: withoutFaker() });
    const got = (await read())!;
    expect(got.prices).toHaveLength(first.length - 1);
    expect(priceOf(got.prices, "Faker")).toBeUndefined();
  });

  test("a played week's row is kept, with one admin alert; the server's own rows are never the file's", async () => {
    const { t, read } = await loaded();
    playGameweek1();
    const lck = (await t.run((ctx) => ctx.db.query("seasons").first()))!._id;
    await t.run((ctx) => ctx.db.insert("prices", { season: lck, fromGameweek: 2, team: "GEN", role: "mid", handle: "Chovy", won: 17_700_000, setBy: "move" }));
    await t.mutation(season.loadSeason, { data: withoutFaker() });
    await t.mutation(season.loadSeason, { data: withoutFaker() });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const got = (await read())!;
    expect(priceOf(got.prices, "Faker")).toBe(priceOf(first, "Faker"));
    expect(got.prices.filter((p) => p.handle === "Chovy").map((p) => p.won)).toEqual([chovy, 17_700_000]);
    const alerts = await t.run((ctx) => ctx.db.query("alerts").collect());
    expect(alerts.map((alert) => alert.kind)).toEqual(["priceKept"]);
    expect(alerts[0]!.message).toContain("player:Faker's price from gameweek 1");
  });

  test("a server's row the file prices too becomes the file's, so a later reload without it removes it", async () => {
    const { t, read } = await loaded();
    const lck = (await t.run((ctx) => ctx.db.query("seasons").first()))!._id;
    await t.run((ctx) => ctx.db.insert("prices", { season: lck, fromGameweek: 2, team: "GEN", role: "mid", handle: "Chovy", won: 17_700_000, setBy: "move" }));
    const withChovy = structuredClone(LCK_2027);
    withChovy.prices.push({ fromGameweek: 2, picks: [{ team: "GEN", role: "mid", handle: "Chovy", won: 17_600_000 }] });
    await t.mutation(season.loadSeason, { data: withChovy });
    expect((await read())!.prices.filter((p) => p.handle === "Chovy").map((p) => p.won)).toEqual([chovy, 17_600_000]);
    await t.mutation(season.loadSeason, { data: LCK_2027 });
    expect((await read())!.prices.filter((p) => p.handle === "Chovy").map((p) => p.won)).toEqual([chovy]);
  });

  test("TR-603: a player signed mid-split is on sale from the next transfer window, never one already open", async () => {
    const { t, read } = await loaded();
    playGameweek1();
    const signed = (fromGameweek: number) => {
      const data = structuredClone(LCK_2027);
      data.prices.push({ fromGameweek, picks: [{ team: "T1", role: "mid", handle: "Poby", won: 6_000_000 }] });
      return data;
    };
    for (const open of [1, 2]) await expect(t.mutation(season.loadSeason, { data: signed(open) })).rejects.toThrow("whose transfers have opened");
    await t.mutation(season.loadSeason, { data: signed(3) });
    expect((await read())!.prices).toContainEqual({ team: "T1", role: "mid", handle: "Poby", fromGameweek: 3, won: 6_000_000 });
  });

  test("a player new to the season is priced in a later split's first week until its window opens (spec/02, Price moves; spec/03)", async () => {
    /** The file with Split 1's first week, gameweek 5, on its own fresh prices; Poby is new in them when `withPoby`.
     *  The LCK Cup is a closed test only when `closedTest`. */
    const withSplit2 = (withPoby: boolean, closedTest = false) => {
      const data = structuredClone(LCK_2027);
      data.splits = data.splits.map((split) => (split.number === 1 ? { ...split, closedTest } : split));
      data.gameweeks.push({ number: 5, split: 2, deadline: "2027-03-03T07:45:00Z", state: "toCome" });
      const picks = structuredClone(first);
      if (withPoby) picks.push({ team: "T1", role: "mid", handle: "Poby", won: 6_000_000 });
      data.prices.push({ fromGameweek: 5, picks });
      return data;
    };
    const { t } = await loaded(withSplit2(false));
    // The LCK Cup all played; Split 1's transfers open 14 days before its first deadline, on 17 Feb.
    vi.useFakeTimers({ now: Date.UTC(2027, 1, 1) });
    await t.mutation(season.loadSeason, { data: withSplit2(true) });
    const poby = await t.run(async (ctx) => (await marketAt(ctx, (await requireSeason(ctx, LCK.competition, LCK.year)).season._id, 5)).prices.get(playerKey("Poby")));
    expect(poby).toBe(6_000_000);
    vi.setSystemTime(Date.UTC(2027, 1, 18));
    const later = withSplit2(true);
    later.prices[1]!.picks.push({ team: "T1", role: "mid", handle: "Clozer", won: 5_000_000 });
    await expect(t.mutation(season.loadSeason, { data: later })).rejects.toThrow(`${playerKey("Clozer")} is new from gameweek 5, whose transfers have opened`);

    // After a closed test, once launch opens sign-up, Split 1 opens the season, so a newcomer is priced until its deadline, 3 Mar (#1214, #1303).
    const tested = (await loaded(openToAll(withSplit2(false, true)))).t;
    const afterTest = openToAll(withSplit2(true, true));
    await tested.mutation(season.loadSeason, { data: afterTest });
    vi.setSystemTime(Date.UTC(2027, 2, 4));
    afterTest.prices[1]!.picks.push({ team: "T1", role: "mid", handle: "Clozer", won: 5_000_000 });
    await expect(tested.mutation(season.loadSeason, { data: afterTest })).rejects.toThrow(`${playerKey("Clozer")} is new from gameweek 5, whose transfers have opened`);
  });
});

describe("a broken season file is refused", () => {
  test("a deadline with no zone", async () => {
    const data = structuredClone(LCK_2027);
    data.gameweeks[0]!.deadline = "2026-12-30T07:45:00";
    await expect(loaded(data)).rejects.toThrow("not an ISO time with its zone");
  });

  test("a coach with a handle", async () => {
    const data = structuredClone(LCK_2027);
    data.prices[0]!.picks.push({ team: "T1", role: "coach", handle: "kkOma", won: 7_000_000 });
    await expect(loaded(data)).rejects.toThrow("a coach has no handle");
  });

  test("a pick priced twice in one gameweek", async () => {
    const data = structuredClone(LCK_2027);
    data.prices[0]!.picks.push({ team: "T1", role: "mid", handle: "Faker", won: 1 });
    await expect(loaded(data)).rejects.toThrow("twice in gameweek 1");
  });

  test("a gold mark other than final stats' 15 minutes (spec/11, Live)", async () => {
    const data = structuredClone(LCK_2027);
    data.settings.scoring.player.goldLeadAt.atMinutes = 14;
    await expect(loaded(data)).rejects.toThrow("read at 14 minutes, but final stats read it at 15");
  });
});
