// Overall's Captains and buffs by tier stored (spec/08, The Leagues page): counted once at a
// gameweek's deadline, with the tier each manager held then, and read as its ten rows. The tier
// cut-offs are the competition's data, passed in, as the rules take them.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import type { Pick } from "../squads/squad";
import { literals } from "../world/seasonSettings";
import { pickOfPrice, pricedPickOf, pricesFor } from "../world/season";
import { gameweekOf } from "./store";
import { carryShown } from "./tables";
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
    if (!carryShown(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its picks can still change.`);
    if ((await countOf(ctx, season, gameweek)) !== null) throw new Error(`Gameweek ${gameweek}'s Captains and buffs are already counted.`);
    const { settings } = (await ctx.db.get(season))!;
    const effects = new Map(settings.buffs.map((buff) => [buff.name, buff.effect]));
    const ranked = ranks.filter(({ rank }) => rank !== null).length;

    const managers: DeadlinePicks[] = [];
    for (const { entry, rank } of ranks) {
      if ((await ctx.db.get(entry))?.season !== season) throw new Error(`Entry ${entry} isn't in season ${season}.`);
      const { tier } = overallTier(rank, ranked, cutoffs);
      await ctx.db.insert("deadlineTiers", { season, gameweek, entry, tier });
      managers.push({ tier, captains: await captainsOf(ctx, entry, gameweek), buff: await buffOf(ctx, entry, gameweek, effects) });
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
    if (!carryShown(deadline, await now(ctx))) return null;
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

/** The entry's Captains for the gameweek: one, or two under Double Captain. None is a broken squad, said so. */
async function captainsOf(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Pick[]> {
  const picks = await ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek))
    .collect();
  const captains = picks.filter((pick) => pick.captain).map(pickOfPrice);
  if (captains.length === 0) throw new Error(`Entry ${entry} has no Captain in gameweek ${gameweek}.`);
  return captains;
}

/** The buff the entry played in the gameweek, by name; one its season doesn't hold is a broken row, said so. */
async function buffOf(ctx: QueryCtx, entry: Id<"entries">, gameweek: number, effects: ReadonlyMap<string, unknown>): Promise<string | null> {
  const play = await ctx.db
    .query("buffPlays")
    .withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek))
    .unique();
  if (play !== null && !effects.has(play.buff)) throw new Error(`Entry ${entry} played ${play.buff}, a buff its season doesn't hold.`);
  return play?.buff ?? null;
}
