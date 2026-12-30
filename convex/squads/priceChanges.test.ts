// Price changes' read (spec/12, Price changes): only the weekly moves, each week's before and after.
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { passDeadlines, world, type T } from "../leagues/store.setup";
import { LCK, MADE_UP_2027 } from "../world/season.fixture";
import { pricedPickKey } from "../world/season";
import { pickKey } from "./squad";
import { m } from "./squads.fixture";

const FIRST = MADE_UP_2027.prices[0]!.picks;
const [riser, faller, handPriced] = FIRST.filter((pick) => pick.role !== "coach");
const coach = FIRST.find((pick) => pick.role === "coach")!;
const read = (t: T) => t.query(api.squads.priceChanges.priceChanges, LCK);

/** A price row stored from a gameweek, set by a weekly move or by hand. */
const price = (t: T, season: Id<"seasons">, pick: (typeof FIRST)[number], fromGameweek: number, won: number, setBy: "move" | "admin" = "move") =>
  t.run((ctx) => ctx.db.insert("prices", { season, fromGameweek, team: pick.team, role: pick.role, ...(pick.handle && { handle: pick.handle }), won, setBy }));

/** A deadline's move stored as run, at `at`. */
const ran = (t: T, season: Id<"seasons">, gameweek: number, at: number, moved: number | null) => t.run((ctx) => ctx.db.insert("priceMoves", { season, gameweek, at, moved }));

describe("the season's price changes", () => {
  test("a season not stored reads null; before the first move there are no weeks, only the open one", async () => {
    const { t } = await world();
    expect(await t.query(api.squads.priceChanges.priceChanges, { ...LCK, year: 1999 })).toBeNull();
    await passDeadlines(t, 1);
    expect(await read(t)).toEqual({ current: 2, weeks: [] });
  });

  test("each week's weekly moves, the price before and after; a price set by hand and a split's first deadline aren't moves", async () => {
    const { t, lck } = await world();
    await passDeadlines(t, 3);
    await ran(t, lck, 1, 1_000, null);
    await ran(t, lck, 2, 2_000, 2);
    await ran(t, lck, 3, 3_000, 0);
    await price(t, lck, riser!, 3, riser!.won + m(0.5));
    await price(t, lck, coach, 3, coach.won - m(0.2));
    await price(t, lck, handPriced!, 3, m(9), "admin");
    await price(t, lck, faller!, 4, faller!.won - m(0.1), "admin");
    await t.run((ctx) =>
      ctx.db.insert("weekStats", { season: lck, gameweek: 2, managers: 4, picks: [{ key: pricedPickKey(riser!), owners: 3, games: 0, series: 0, points: 0, lines: {} }] }),
    );

    const { current, weeks } = (await read(t))!;
    expect(current).toBe(4);
    // Gameweek 2's move set Week 3's prices; gameweek 3's moved nobody, so Week 4 lists none.
    expect(weeks.map(({ gameweek, at, changes }) => [gameweek, at, changes.length])).toEqual([[3, 2_000, 2], [4, 3_000, 0]]);
    const byKey = new Map(weeks[0]!.changes.map((change) => [pickKey(change), change]));
    expect(byKey.get(pricedPickKey(riser!))).toMatchObject({ was: riser!.won, now: riser!.won + m(0.5), owned: 0.75 });
    expect(byKey.get(pricedPickKey(coach))).toMatchObject({ role: "coach", was: coach.won, now: coach.won - m(0.2), owned: 0 });
    expect(byKey.get(pricedPickKey(riser!))!.name).toBeTruthy();
  });
});

describe("after a closed test (spec/12, Price changes; #1332)", () => {
  /** The LCK Cup, a closed test, is gameweeks 1 and 2, Split 1 gameweeks 3 and 4; with `closedTest` false the Cup is
   *  played for real, a split before Split 1 as Split 1 is before Split 2. Gameweek 1's deadline moved Week 2's prices. */
  async function cupThenSplit(closedTest: boolean) {
    const { t, lck } = await world();
    await t.run(async (ctx) => {
      const stored = (await ctx.db.get(lck))!;
      await ctx.db.patch(lck, { splits: stored.splits.map((split) => (split.number === 1 ? { ...split, closedTest } : split)) });
      for (const gameweek of await ctx.db.query("gameweeks").collect()) {
        if (gameweek.number >= 3) await ctx.db.patch(gameweek._id, { split: 2 });
      }
    });
    await ran(t, lck, 1, 1_000, 1);
    await price(t, lck, riser!, 2, riser!.won + m(0.5));
    return { t, lck };
  }
  /** Split 1's first move, at gameweek 3's deadline, setting Week 4's prices. */
  async function firstSplitMove(t: T, lck: Id<"seasons">) {
    await passDeadlines(t, 3);
    await ran(t, lck, 3, 3_000, 1);
    await price(t, lck, faller!, 4, faller!.won - m(0.1));
  }
  const weekNumbers = async (t: T) => (await read(t))!.weeks.map(({ gameweek }) => gameweek);

  test("testers see the test's moves while it is on", async () => {
    const { t } = await cupThenSplit(true);
    await passDeadlines(t, 1);
    expect(await weekNumbers(t)).toEqual([2]);
  });

  test("once the split after it is open, none until its first move, then only its own; no stored price is deleted", async () => {
    const { t, lck } = await cupThenSplit(true);
    await passDeadlines(t, 2);
    await ran(t, lck, 2, 2_000, 0);
    expect(await read(t)).toEqual({ current: 3, weeks: [] });
    await firstSplitMove(t, lck);
    expect(await weekNumbers(t)).toEqual([4]);
    const kept = await t.run((ctx) => ctx.db.query("prices").collect());
    expect(kept.some((row) => row.fromGameweek === 2 && pricedPickKey(row) === pricedPickKey(riser!))).toBe(true);
  });

  test("a split after one played for real opens on that split's last moves", async () => {
    const { t, lck } = await cupThenSplit(false);
    await passDeadlines(t, 2);
    expect(await weekNumbers(t)).toEqual([2]);
    await firstSplitMove(t, lck);
    expect(await weekNumbers(t)).toEqual([2, 4]);
  });
});
