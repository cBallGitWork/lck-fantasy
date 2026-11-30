// Overall's Captains and buffs by tier stored (spec/08, The Leagues page): counted once at a
// gameweek's deadline, with the tier each manager held then, and read as its ten rows. The tier
// cut-offs are the competition's data, passed in, as the rules take them.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { captainsOf as captainIds } from "../squads/carry";
import type { Pick } from "../squads/squad";
import { playedBuff, storedWeek } from "../squads/storedWeek";
import { literals } from "../world/seasonSettings";
import { pricedPickOf, pricesFor } from "../world/season";
import { gameweekOf } from "./store";
import { picksShown } from "./tables";
import { TIER_PICKS_FROM_GAMEWEEK, tierPicks, type DeadlinePicks } from "./tierPicks";
import { overallTier, TIER_NAMES } from "./tiers";

const tierCutoff = v.object({
  tier: literals(TIER_NAMES),
  division: v.union(v.literal(1), v.literal(2), v.literal(3), v.literal(4), v.null()),
  topPercent: v.number(),
});

/** At a gameweek's deadline: each entry's tier from its Overall season rank (null while Unranked),
 *  stored as it stands, then the ten rows counted from every entry's Captains and buff. Once a
 *  gameweek: its count is what the deadline saw, so a second is a broken call, said so. */
export const countTierPicks = internalMutation({
  args: {
    season: v.id("seasons"),
    gameweek: v.number(),
    ranks: v.array(v.object({ entry: v.id("entries"), rank: v.union(v.number(), v.null()) })),
    cutoffs: v.array(tierCutoff),
  },
  handler: async (ctx, { season, gameweek, ranks, cutoffs }) => {
    const { deadline } = await gameweekOf(ctx, season, gameweek);
    if (!picksShown(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its picks can still change.`);
    if ((await countOf(ctx, season, gameweek)) !== null) throw new Error(`Gameweek ${gameweek}'s Captains and buffs are already counted.`);
    const { settings } = (await ctx.db.get(season))!;
    const effects = new Map(settings.buffs.map((buff) => [buff.name, buff.effect]));
    const ranked = ranks.filter(({ rank }) => rank !== null).length;

    const managers: DeadlinePicks[] = [];
    for (const { entry, rank } of ranks) {
      if ((await ctx.db.get(entry))?.season !== season) throw new Error(`Entry ${entry} isn't in season ${season}.`);
      const { tier } = overallTier(rank, ranked, cutoffs);
      await ctx.db.insert("deadlineTiers", { season, gameweek, entry, tier });
      const buff = await playedBuff(ctx, entry, gameweek, settings.buffs);
      managers.push({ tier, captains: await captainsOf(ctx, entry, gameweek), buff: buff?.name ?? null });
    }

    const prices = pricesFor(await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", season)).collect(), gameweek);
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
    if (!picksShown(deadline, await now(ctx))) return null;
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
 *  then, carried over if unchanged. No squad is a broken entry, said so. */
async function captainsOf(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Pick[]> {
  const week = await storedWeek(ctx, entry, gameweek);
  if (week === null) throw new Error(`Entry ${entry} has no Captain in gameweek ${gameweek}.`);
  const starters = new Map(week.squad.starters.map(({ pick }) => [pick.id, pick]));
  return captainIds(week.armband).map((id) => {
    const captain = starters.get(id);
    if (captain === undefined) throw new Error(`Entry ${entry}'s Captain ${id} isn't a starter in gameweek ${gameweek}.`);
    return captain;
  });
}
