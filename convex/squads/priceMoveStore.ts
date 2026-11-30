// Each deadline's price move stored (spec/02, Price moves; Craig, 30 Nov 2026): straight after a
// gameweek's deadline, its transfers and owners, and form up to the week before, move each pick a
// step at most; the new prices are stored from the next gameweek, for its transfers. Form's points
// per series are passed in until they are read from stored games (#503).
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweekOf } from "../leagues/store";
import { picksShown } from "../leagues/tables";
import { pricedPick } from "../schema";
import { pickOfPrice, pricedPickOf, pricesFor } from "../world/season";
import { nextPrices, type PriceWeek } from "./prices";
import { pickKey } from "./squad";

/** prices.ts's PriceLine: where first prices put the line, which form is priced on. */
const priceLine = v.object({
  ownLow: v.number(),
  ownHigh: v.number(),
  teamLow: v.number(),
  teamHigh: v.number(),
  coachLow: v.number(),
  coachHigh: v.number(),
  topBlend: v.number(),
});

/** A pick's form going into the move: its team strength from first prices, its points in each
 *  series one list per gameweek, oldest first, up to the week before, and whether it played that week. */
const pickForm = v.object({
  ...pricedPick,
  teamShare: v.number(),
  weekSeriesPoints: v.array(v.array(v.number())),
  playedLastWeek: v.boolean(),
});

/**
 * At gameweek `gameweek`'s deadline: every priced pick moved a step at most and stored from the next
 * gameweek. A split's first deadline doesn't move prices, nor does its last, as the next split starts
 * on fresh ones; both return `moved: null`. Transfers are the changes from each squad saved at the
 * last deadline; a new squad counts only as owners. A pick with no form row isn't moved on form.
 * Once a gameweek: a second is a broken call, said so. A move that changed no price stores no row,
 * so a second run after it isn't caught: harmless, as it reads the same squads and stores the same.
 */
export const movePrices = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), line: priceLine, form: v.array(pickForm) },
  handler: async (ctx, { season, gameweek, line, form }) => {
    const { deadline, split } = await gameweekOf(ctx, season, gameweek);
    if (!picksShown(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its squads can still change.`);
    const next = await ctx.db
      .query("gameweeks")
      .withIndex("by_season", (q) => q.eq("season", season).eq("number", gameweek + 1))
      .unique();
    const opensSplit = (await ctx.db
      .query("gameweeks")
      .withIndex("by_season", (q) => q.eq("season", season).eq("number", gameweek - 1))
      .unique())?.split !== split;
    if (opensSplit || next?.split !== split) return { moved: null };

    const rows = await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", season)).collect();
    if (rows.some((row) => row.fromGameweek === gameweek + 1)) throw new Error(`Gameweek ${gameweek + 1}'s prices are already stored.`);
    const prices = pricesFor(rows, gameweek);
    const { settings } = (await ctx.db.get(season))!;

    const formOf = new Map(form.map((row) => [pickKey(pickOfPrice(row)), row]));
    for (const key of formOf.keys()) if (!prices.has(key)) throw new Error(`Form for ${key}, a pick with no price in gameweek ${gameweek}.`);
    const { managers, owners, netTransfers } = await demand(ctx, season, gameweek);
    const pickOf = new Map(rows.map((row) => [pickKey(pickOfPrice(row)), row]));
    const weeks: PriceWeek[] = [...prices].map(([key, won]) => {
      const f = formOf.get(key);
      return {
        key,
        role: pickOf.get(key)!.role,
        won,
        teamShare: f?.teamShare ?? 0,
        weekSeriesPoints: f?.weekSeriesPoints ?? [],
        playedThisWeek: f?.playedLastWeek ?? false,
        netTransfers: netTransfers.get(key) ?? 0,
        owners: owners.get(key) ?? 0,
      };
    });

    let moved = 0;
    for (const [key, won] of nextPrices(weeks, managers, line, settings.prices)) {
      if (won === prices.get(key)) continue;
      await ctx.db.insert("prices", { season, fromGameweek: gameweek + 1, ...pricedPickOf(pickOfPrice(pickOf.get(key)!)), won });
      moved++;
    }
    return { moved };
  },
});

/** Every entry with a saved squad at the deadline (spec/02's "managers"), each pick's owners, and its
 *  transfers in less out since the last deadline; a squad first saved this gameweek counts only as owners. */
async function demand(ctx: QueryCtx, season: Id<"seasons">, gameweek: number) {
  const owners = new Map<string, number>();
  const netTransfers = new Map<string, number>();
  const add = (counts: Map<string, number>, key: string, by: number) => counts.set(key, (counts.get(key) ?? 0) + by);
  let managers = 0;
  for (const entry of await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
    const squad = await squadAt(ctx, entry._id, gameweek);
    if (squad === null) continue;
    managers++;
    for (const key of squad) add(owners, key, 1);
    const before = await squadAt(ctx, entry._id, gameweek - 1);
    if (before === null) continue;
    for (const key of squad) if (!before.has(key)) add(netTransfers, key, 1);
    for (const key of before) if (!squad.has(key)) add(netTransfers, key, -1);
  }
  return { managers, owners, netTransfers };
}

/** An entry's squad as saved at `gameweek`'s deadline: its picks from the latest gameweek up to it,
 *  by `pickKey`; null before its first. */
async function squadAt(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Set<string> | null> {
  const latest = await ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).lte("gameweek", gameweek))
    .order("desc")
    .first();
  if (latest === null) return null;
  const picks = await ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", latest.gameweek))
    .collect();
  return new Set(picks.map((pick) => pickKey(pickOfPrice(pick))));
}
