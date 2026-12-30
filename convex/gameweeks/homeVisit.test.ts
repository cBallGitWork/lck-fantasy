// What one visit to Home reads of the season's prices and settings (#1205): each week's market is one stored row,
// and only the weeks past their deadline have their kept settings read, so a visit costs the same in September as in January.
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { MS_PER_DAY } from "../../shared/time";
import { bytesReadBy, signedInAs } from "../test.setup";
import { keepSettings, keptSettings } from "../world/gameweekSettings";
import { marketAt, storeMarkets } from "../world/markets";
import type { Pick } from "../squads/squad";
import { academyOf, onSaleRows, pickOfPrice, pricedPickKey, pricedPickOf, priceRowsOf } from "../world/season";
import { LCK } from "../world/season.fixture";
import { gameweeksOf } from "./gameweek";
import { BRO_SQUAD, world } from "./pointsStore.fixture";

/** A season as long as a year of LCK weeks, about 24. */
const WEEKS = 24;
/** Weeks of price moves, every pick on sale moving each. */
const MOVED_WEEKS = 20;
const MOVE = 100_000;
/** The moment the deadlines are set from, the same for every world, so their visits show the same. */
const AT = Date.now();

/** Gameweeks after the season file's up to `WEEKS`, each as its last one is, and every deadline a day after the one before;
 *  gameweek 1's passed half a day before `AT` and it is final, so gameweek 2 is open. */
async function longSeason(ctx: MutationCtx, season: Id<"seasons">) {
  const stored = await gameweeksOf(ctx, season);
  const last = stored.at(-1)!;
  const kept = (await keptSettings(ctx, last))!;
  for (let number = last.number + 1; number <= WEEKS; number++) {
    await ctx.db.insert("gameweeks", { season, number, split: last.split, stage: last.stage, deadline: 0, state: "toCome" });
    await keepSettings(ctx, season, number, kept);
  }
  for (const row of await gameweeksOf(ctx, season)) {
    await ctx.db.patch(row._id, { state: row.number === 1 ? "final" : "toCome", deadline: AT + (row.number - 1.5) * MS_PER_DAY });
  }
}

/** Every pick on sale moved up `MOVE` at each of the first `weeks` deadlines, as the weekly moves store them. */
async function moves(ctx: MutationCtx, season: Id<"seasons">, weeks: number) {
  const onSale = [...onSaleRows(await priceRowsOf(ctx, season), await gameweeksOf(ctx, season), 1).values()];
  for (let from = 2; from <= weeks + 1; from++) {
    for (const row of onSale) await ctx.db.insert("prices", { season, fromGameweek: from, ...pricedPickOf(pickOfPrice(row)), won: row.won + (from - 1) * MOVE, ...academyOf(row), setBy: "move" });
  }
  await storeMarkets(ctx, season);
}

/** A long season with Ace's team and `weeks` weeks of price moves. */
async function season(weeks: number) {
  const w = await world();
  await w.entry("Ace", BRO_SQUAD);
  await w.t.run(async (ctx) => {
    await longSeason(ctx, w.season);
    await moves(ctx, w.season, weeks);
  });
  return w;
}

/** The reads a visit to Home makes of the manager's own week, his Points, the front door, his feed and the break. */
async function visit({ t }: Awaited<ReturnType<typeof world>>) {
  const me = signedInAs(t, "Ace");
  const shown: unknown[] = [];
  const bytes = await bytesReadBy(async () => {
    shown.push(await me.query(api.gameweeks.homeFacts.homeFacts, LCK));
    shown.push(await me.query(api.squads.weekStore.myWeek, LCK));
    shown.push(await me.query(api.gameweeks.myPoints.myWeekPoints, LCK));
    shown.push(await t.query(api.signIn.frontDoor.frontDoor, LCK));
    shown.push(await me.query(api.following.weeks.followedWeeks, LCK));
    shown.push(await t.query(api.gameweeks.betweenSplits.betweenSplits, LCK));
  });
  return { bytes, shown };
}

describe("a visit to Home (#1205)", () => {
  test("reads about the same with 20 weeks of price moves as with one", async () => {
    const one = await visit(await season(1));
    const twenty = await visit(await season(MOVED_WEEKS));
    // Gameweek 2's prices are the same in both: only the later weeks' moves differ.
    expect(twenty.shown).toEqual(one.shown);
    expect(Math.abs(twenty.bytes - one.bytes)).toBeLessThan(1_000);
  }, 120_000);

  test("reads the kept settings of no week after the open one", async () => {
    const w = await season(1);
    const before = await visit(w);
    // Every week after the open one keeps a long-named buff more: the visit reads none of them. The front door reads the open week's own.
    await w.t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", w.season).gte("gameweek", 3)).collect()) {
        const buffs = [...row.settings.buffs, { ...row.settings.buffs[0]!, name: "x".repeat(10_000) }];
        await ctx.db.patch(row._id, { settings: { ...row.settings, buffs } });
      }
    });
    expect(await visit(w)).toEqual(before);
  }, 120_000);

  test("each week's stored market is the one its price rows make, each move in it", async () => {
    const { t, season: id } = await season(MOVED_WEEKS);
    await t.run(async (ctx) => {
      const markets = async () => Promise.all(Array.from({ length: WEEKS }, (_, i) => marketAt(ctx, id, i + 1)));
      const stored = await markets();
      // Read from the price rows, as before #1205, with no market stored.
      for (const row of await ctx.db.query("markets").collect()) await ctx.db.delete(row._id);
      expect(stored).toEqual(await markets());
      const [, team, role, handle] = BRO_SQUAD[0]!;
      const key = pricedPickKey({ team, role: role as Pick["role"], handle });
      expect(stored[MOVED_WEEKS]!.prices.get(key)).toBe(stored[0]!.prices.get(key)! + MOVED_WEEKS * MOVE);
    });
  }, 120_000);
});
