import { convexTest, type TestConvex } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import type { Id, TableNames } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import schema from "../schema";
import { bookDueMoves } from "../squads/priceMoveStore";
import { modules } from "../test.setup";
import { settledGameweeksOf } from "./gameweekSettings";
import { LCK_2027 } from "./season";

type T = TestConvex<typeof schema>;

/** data/lck's 2027 season loaded. */
async function loaded() {
  const t = convexTest(schema, modules);
  const season = await t.mutation(internal.world.season.loadSeason, {});
  return { t, season };
}

/** Gameweek `number` as a row stored before #888 held it: its settings on its own row, with
 *  `hitPoints`, and none kept apart. */
const asBefore888 = (t: T, season: Id<"seasons">, number: number, hitPoints: number) =>
  t.run(async (ctx) => {
    const kept = (await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", number)).unique())!;
    const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", number)).unique())!;
    const settings = { ...kept.settings, transfers: { ...kept.settings.transfers, hitPoints } };
    await ctx.db.patch(row._id, { ranUnder: { settings, stages: kept.stages } });
    await ctx.db.delete(kept._id);
  });

/** Each gameweek's hit cost as it runs, in number order. */
const hitPoints = (t: T, season: Id<"seasons">) =>
  t.run(async (ctx) => (await settledGameweeksOf(ctx, (await ctx.db.get(season))!)).map((one) => one.runsUnder.settings.transfers.hitPoints));

const settingsOnRows = (t: T) => t.run(async (ctx) => (await ctx.db.query("gameweeks").collect()).filter((row) => row.ranUnder !== undefined).length);

describe("each gameweek's settings, kept apart from its row (#888)", () => {
  const HIT = LCK_2027.settings.transfers.hitPoints;

  test("a loaded gameweek's row holds no settings: each keeps the season's apart, one row a gameweek", async () => {
    const { t } = await loaded();
    expect(await settingsOnRows(t)).toBe(0);
    const kept = await t.run(async (ctx) => (await ctx.db.query("gameweekSettings").withIndex("by_gameweek").collect()).map(({ gameweek, settings, stages }) => ({ gameweek, settings, stages })));
    expect(kept).toEqual(LCK_2027.gameweeks.map(({ number }) => ({ gameweek: number, settings: LCK_2027.settings, stages: LCK_2027.stages })));
  });

  test("the minute deadline job reads gameweek rows, never the settings they keep", async () => {
    const { t } = await loaded();
    const read = await t.run(async (ctx) => {
      const tables = new Set<TableNames>();
      const db = new Proxy(ctx.db, {
        get(target, prop) {
          if (prop === "query") return (table: TableNames) => (tables.add(table), target.query(table));
          const value = Reflect.get(target, prop) as unknown;
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      await bookDueMoves({ ...ctx, db } as MutationCtx);
      return [...tables];
    });
    expect(read).toContain("gameweeks");
    expect(read).not.toContain("gameweekSettings");
    expect(await settingsOnRows(t)).toBe(0);
  });

  test("a season stored before it moves over at the deadline job's first run, nothing lost", async () => {
    const { t, season } = await loaded();
    await asBefore888(t, season, 1, 4);
    await asBefore888(t, season, 2, 5);
    // Gameweek 2 already keeps its settings apart too: those stand.
    await t.run((ctx) => ctx.db.insert("gameweekSettings", { season, gameweek: 2, settings: { ...LCK_2027.settings, transfers: { ...LCK_2027.settings.transfers, hitPoints: 7 } }, stages: LCK_2027.stages }));
    const before = await hitPoints(t, season);
    expect(before.slice(0, 3)).toEqual([4, 7, HIT]);
    await t.mutation(internal.squads.priceMoveStore.moveDuePrices, {});
    expect(await settingsOnRows(t)).toBe(0);
    expect(await hitPoints(t, season)).toEqual(before);
    await t.mutation(internal.squads.priceMoveStore.moveDuePrices, {});
    expect(await t.run(async (ctx) => (await ctx.db.query("gameweekSettings").collect()).length)).toBe(LCK_2027.gameweeks.length);
  });

  test("a reload moves a passed gameweek's settings off its row, kept as it ran", async () => {
    const { t, season } = await loaded();
    await asBefore888(t, season, 1, 4);
    await t.run(async (ctx) => {
      const first = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", 1)).unique())!;
      await ctx.db.patch(first._id, { deadline: Date.now() - 1 });
    });
    await t.mutation(internal.world.season.loadSeason, {});
    expect(await settingsOnRows(t)).toBe(0);
    expect((await hitPoints(t, season)).slice(0, 2)).toEqual([4, HIT]);
  });
});
