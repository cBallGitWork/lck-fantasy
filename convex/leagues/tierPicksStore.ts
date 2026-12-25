// Overall's Captains and buffs by tier stored (spec/08, The Leagues page): counted once at a
// gameweek's deadline, with the tier each manager held then, and read as its ten rows. The tier
// cut-offs are the season's settings (`tierCutoffs`).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { captainsOf as captainIds } from "../squads/carry";
import type { Pick } from "../squads/squad";
import { playedBuff, requireWiped, storedWeek } from "../squads/storedWeek";
import { deadlinePassed, gameweekOf, gameweeksOf } from "../gameweeks/gameweek";
import { pricedPickOf, pricesAt } from "../world/season";
import { TIER_PICKS_FROM_GAMEWEEK, tierPicks, type DeadlinePicks } from "./tierPicks";
import { overallTier } from "./tiers";

/** At a gameweek's deadline: each entry's tier from its Overall season rank (null while Unranked),
 *  stored as it stands, then the ten rows counted from every entry's Captains and buff. Once a
 *  gameweek: its count is what the deadline saw, so a second is a broken call, said so. */
export const countTierPicks = internalMutation({
  args: {
    season: v.id("seasons"),
    gameweek: v.number(),
    ranks: v.array(v.object({ entry: v.id("entries"), rank: v.union(v.number(), v.null()) })),
  },
  handler: async (ctx, { season, gameweek, ranks }) => {
    const { deadline } = await gameweekOf(ctx, season, gameweek);
    if (!deadlinePassed(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its picks can still change.`);
    if ((await countOf(ctx, season, gameweek)) !== null) throw new Error(`Gameweek ${gameweek}'s Captains and buffs are already counted.`);
    const { settings } = (await ctx.db.get(season))!;
    const effects = new Map(settings.buffs.map((buff) => [buff.name, buff.effect]));
    const ranked = ranks.filter(({ rank }) => rank !== null).length;

    const gameweeks = await gameweeksOf(ctx, season);
    const managers: DeadlinePicks[] = [];
    for (const { entry, rank } of ranks) {
      const held = await ctx.db.get(entry);
      if (held?.season !== season) throw new Error(`Entry ${entry} isn't in season ${season}.`);
      const { tier } = overallTier(rank, ranked, settings.tierCutoffs);
      await ctx.db.insert("deadlineTiers", { season, gameweek, entry, tier });
      const captains = await captainsOf(ctx, held, gameweeks, gameweek);
      if (captains === null) continue;
      const buff = await playedBuff(ctx, entry, gameweek, settings.buffs);
      managers.push({ tier, captains, buff: buff?.name ?? null });
    }

    const prices = await pricesAt(ctx, season, gameweek);
    const rows = tierPicks(managers, prices).map(({ captain, buff, ...row }) => ({
      ...row,
      captain: captain && { ...pricedPickOf(captain.pick), share: captain.share },
      buff: buff && { ...buff, effect: effects.get(buff.name)! },
    }));
    await ctx.db.insert("tierPicks", { season, gameweek, rows });
  },
});

/** A gameweek's ten rows, Challenger to Iron, and the tier `entry` held at its deadline. Null before
 *  gameweek 2 and before the deadline, as the Captain column (spec/08), and until the deadline's
 *  count has run. */
export const tierPicksOf = internalQuery({
  args: { season: v.id("seasons"), gameweek: v.number(), entry: v.optional(v.id("entries")) },
  handler: async (ctx, { season, gameweek, entry }) => {
    if (gameweek < TIER_PICKS_FROM_GAMEWEEK) return null;
    const { deadline } = await gameweekOf(ctx, season, gameweek);
    if (!deadlinePassed(deadline, await now(ctx))) return null;
    const count = await countOf(ctx, season, gameweek);
    if (count === null) return null;
    const mine =
      entry === undefined
        ? null
        : await ctx.db
            .query("deadlineTiers")
            .withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek).eq("entry", entry))
            .unique();
    return { rows: count.rows, mine: mine?.tier ?? null };
  },
});

const countOf = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db
    .query("tierPicks")
    .withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek))
    .unique();

/** The entry's Captains for the gameweek: one, or two under Double Captain, from the squad standing
 *  then, carried over if unchanged. Null with no team saved for the split (spec/03), who counts in no row. */
async function captainsOf(ctx: QueryCtx, entry: Doc<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Promise<Pick[] | null> {
  const week = await storedWeek(ctx, entry._id, gameweeks, gameweek);
  if (week === null) {
    requireWiped(entry, gameweeks, gameweek);
    return null;
  }
  const starters = new Map(week.squad.starters.map(({ pick }) => [pick.id, pick]));
  return captainIds(week.armband).map((id) => {
    const captain = starters.get(id);
    if (captain === undefined) throw new Error(`Entry ${entry._id}'s Captain ${id} isn't a starter in gameweek ${gameweek}.`);
    return captain;
  });
}
