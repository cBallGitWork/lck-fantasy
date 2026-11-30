// Each deadline's price move stored (spec/02, Price moves; Craig, 30 Nov 2026): straight after a
// gameweek's deadline, its transfers and owners, and form up to the week before from stored games,
// move each pick a step at most; the new prices are stored from the next gameweek, for its transfers.
// Form goes through the split's line from its first prices, stored with the season.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweekSeriesPoints } from "../gameweeks/pointsStore";
import { gameweekOf } from "../leagues/store";
import { picksShown } from "../leagues/tables";
import { pickOfPrice, pricedPickOf, pricesFor } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { nextPrices, type PriceSettings, type PriceWeek } from "./prices";
import { pickKey } from "./squad";

/**
 * At each of `gameweeks`' deadlines in turn, the first now and each next in its own run once the one
 * before is stored: every priced pick moved a step at most and stored from the next gameweek. A
 * split's first deadline doesn't move prices, nor does its last, as the next split starts on fresh
 * ones; both return `moved: null`. Transfers are the changes from each squad saved at the last
 * deadline; a new squad counts only as owners. Once a gameweek: a second is a broken call, said so.
 * A move that changed no price stores no row, so a second run after it isn't caught: harmless, as
 * it reads the same squads and games and stores the same.
 */
export const movePrices = internalMutation({
  args: { season: v.id("seasons"), gameweeks: v.array(v.number()) },
  handler: async (ctx, { season, gameweeks: [gameweek, ...rest] }) => {
    if (gameweek === undefined) throw new Error("No gameweek to move prices at.");
    const result = await moveAt(ctx, season, gameweek);
    if (rest.length > 0) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.movePrices, { season, gameweeks: rest });
    return result;
  },
});

async function moveAt(ctx: MutationCtx, seasonId: Id<"seasons">, gameweek: number): Promise<{ moved: number | null }> {
  const { deadline, split } = await gameweekOf(ctx, seasonId, gameweek);
  if (!picksShown(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its squads can still change.`);
  const next = await ctx.db
    .query("gameweeks")
    .withIndex("by_season", (q) => q.eq("season", seasonId).eq("number", gameweek + 1))
    .unique();
  const opensSplit = (await ctx.db
    .query("gameweeks")
    .withIndex("by_season", (q) => q.eq("season", seasonId).eq("number", gameweek - 1))
    .unique())?.split !== split;
  if (opensSplit || next?.split !== split) return { moved: null };

  const rows = await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", seasonId)).collect();
  if (rows.some((row) => row.fromGameweek === gameweek + 1)) throw new Error(`Gameweek ${gameweek + 1}'s prices are already stored.`);
  const prices = pricesFor(rows, gameweek);
  const season = (await ctx.db.get(seasonId))!;
  const priceLine = season.priceLines?.find((one) => one.split === split);
  if (priceLine === undefined) throw new Error(`Season ${seasonId} has no price line for split ${split}: form has nothing to be priced on.`);
  const shareOf = new Map(priceLine.teamShares.map(({ team, share }) => [team, share]));

  const pickOf = new Map(rows.map((row) => [pickKey(pickOfPrice(row)), row]));
  const form = await formOf(ctx, season, gameweek, [...prices.keys()], season.settings.prices);
  const { managers, owners, netTransfers } = await demand(ctx, seasonId, gameweek);
  const weeks: PriceWeek[] = [...prices].map(([key, won]) => {
    const { team, role } = pickOf.get(key)!;
    const teamShare = shareOf.get(team);
    if (teamShare === undefined) throw new Error(`Team ${team} has no strength in split ${split}'s price line.`);
    const { weekSeriesPoints, playedLastWeek } = form.get(key)!;
    return { key, role, won, teamShare, weekSeriesPoints, playedThisWeek: playedLastWeek, netTransfers: netTransfers.get(key) ?? 0, owners: owners.get(key) ?? 0 };
  });

  let moved = 0;
  for (const [key, won] of nextPrices(weeks, managers, priceLine.line, season.settings.prices)) {
    if (won === prices.get(key)) continue;
    await ctx.db.insert("prices", { season: seasonId, fromGameweek: gameweek + 1, ...pricedPickOf(pickOfPrice(pickOf.get(key)!)), won });
    moved++;
  }
  return { moved };
}

/** Each pick's points per series, one list per gameweek he played, oldest first, from the week
 *  before `gameweek` back until each has his last `formWeeks` or the season's first; and whether he
 *  played the week before (spec/02: form moves only a pick who played that gameweek). */
async function formOf(ctx: QueryCtx, season: Doc<"seasons">, gameweek: number, keys: readonly string[], { formWeeks }: PriceSettings) {
  const competition = await ctx.db.get(season.competition);
  if (competition === null) throw new Error(`Season ${season._id} has lost its competition.`);
  const codes = await teamCodesOf(ctx, competition.name);
  const form = new Map(keys.map((key) => [key, { weekSeriesPoints: [] as number[][], playedLastWeek: false }]));
  for (let week = gameweek - 1; week >= 1; week--) {
    const points = await gameweekSeriesPoints(ctx, season, codes, week);
    for (const [key, series] of points) {
      const pick = form.get(key);
      if (pick === undefined) continue;
      if (pick.weekSeriesPoints.length < formWeeks) pick.weekSeriesPoints.unshift(series);
      if (week === gameweek - 1) pick.playedLastWeek = true;
    }
    if ([...form.values()].every((pick) => pick.weekSeriesPoints.length >= formWeeks)) break;
  }
  return form;
}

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
