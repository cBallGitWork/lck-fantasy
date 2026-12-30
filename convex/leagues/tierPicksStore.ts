// Overall's Captains and buffs by tier stored (spec/08, The Leagues page): counted once at a
// gameweek's deadline, with the tier each manager held then, and read as its ten rows. The tier
// cut-offs are the season's settings (`tierCutoffs`).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, query, type ActionCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { captainsOf as captainIds } from "../squads/carry";
import type { Pick } from "../squads/squad";
import { playedBuff, requireWiped, storedWeek } from "../squads/storedWeek";
import { tierName } from "../world/seasonSettings";
import { deadlinePassed, gameweekIn, gameweekOf, gameweeksOf, lastFinal } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE, everyPage } from "../gameweeks/pointsStore";
import { tierPicksRow } from "../schema";
import { entryOf, signedInAccount } from "../signIn/store";
import type { BuffEffect } from "../squads/buffs";
import { findSeason, pickName, pickOfPrice, pricedPickKey, pricedPickOf, pricesAt, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import type { FinishersPage } from "./seasonFinishes";
import { leagueTable } from "./tables";
import { TIER_PICKS_FROM_GAMEWEEK, tierPicks, type DeadlinePicks } from "./tierPicks";
import { finalTiers, hasTier, type TierName } from "./tiers";

const weekArgs = { season: v.id("seasons"), gameweek: v.number() };
type Week = { season: Id<"seasons">; gameweek: number };

/** What a gameweek's count needs besides its managers: the latest week with points in and the latest final one
 *  before it, each null with none, its prices by pick, and each buff's effect by name. */
interface CountNeeds {
  through: number | null;
  lastFinal: number | null;
  prices: [string, number][];
  effects: [string, BuffEffect][];
}

/** A gameweek's Captains and buffs by tier counted once its deadline has passed, a page of managers a run, as
 *  part of the job that finishes gameweeks (convex/gameweeks/finishWeek.ts): each manager's tier from the Overall
 *  season table as it stood then, then the ten rows. Nothing for gameweek 1, the first week any manager plays, or
 *  one already counted. */
export async function keepTierPicks(ctx: ActionCtx, week: Week): Promise<void> {
  const needs: CountNeeds | null = await ctx.runQuery(internal.leagues.tierPicksStore.countNeeds, week);
  if (needs === null) return;
  const held = needs.through === null ? [] : await tiersAfter(ctx, week.season, needs.through, needs.lastFinal);
  const managers: DeadlinePicks[] = [];
  for (let from = 0; from < held.length; from += ENTRIES_PER_PAGE) {
    managers.push(...(await ctx.runMutation(internal.leagues.tierPicksStore.storeTiers, { ...week, held: held.slice(from, from + ENTRIES_PER_PAGE) })));
  }
  const effects = new Map(needs.effects);
  const rows = tierPicks(managers, new Map(needs.prices)).map(({ captain, buff, ...row }) => ({
    ...row,
    captain: captain && { ...pricedPickOf(captain.pick), share: captain.share },
    buff: buff && { ...buff, effect: effects.get(buff.name)! },
  }));
  await ctx.runMutation(internal.leagues.tierPicksStore.storeTierPicks, { ...week, rows });
}

/** Each manager's tier on the whole Overall season table after gameweek `through`, as the page shows it: one with
 *  no final gameweek of his own holds a rank there but no tier yet (`hasTier`), so isn't listed. */
async function tiersAfter(ctx: ActionCtx, season: Id<"seasons">, through: number, lastFinal: number | null): Promise<{ entry: Id<"entries">; tier: TierName }[]> {
  const pages = await everyPage((paginationOpts): Promise<FinishersPage> => ctx.runQuery(internal.leagues.seasonFinishes.finishersPage, { season, through, paginationOpts }));
  const { range, cutoffs } = pages[0]!;
  const finishers = new Map(pages.flatMap((page) => page.finishers).map((one) => [one.member.entryId, one]));
  const table = leagueTable([...finishers.values()].map((one) => one.member), range, range.first, range.last);
  return finalTiers(table, cutoffs).flatMap(({ entryId, tier: { tier } }) => {
    const { entry, firstGameweek } = finishers.get(entryId)!;
    return hasTier(firstGameweek, lastFinal) ? [{ entry, tier }] : [];
  });
}

export const countNeeds = internalQuery({
  args: weekArgs,
  handler: async (ctx, { season, gameweek }): Promise<CountNeeds | null> => {
    if (gameweek < TIER_PICKS_FROM_GAMEWEEK || (await countOf(ctx, season, gameweek)) !== null) return null;
    // The first week anyone plays, whatever its number (a split after wiped weeks): nobody holds a tier yet (#1202).
    if (!(await anyPlayedBefore(ctx, season, gameweek))) return null;
    const gameweeks = await gameweeksOf(ctx, season);
    const { deadline } = gameweekIn(gameweeks, season, gameweek);
    if (!deadlinePassed(deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its picks can still change.`);
    const before = gameweeks.filter((one) => one.number < gameweek);
    const { settings } = (await ctx.db.get(season))!;
    return {
      through: before.filter((one) => one.pointsIn === true).at(-1)?.number ?? null,
      lastFinal: lastFinal(before)?.number ?? null,
      prices: [...(await pricesAt(ctx, season, gameweek))],
      effects: settings.buffs.map(({ name, effect }) => [name, effect]),
    };
  },
});

/** A page of managers' tiers at a deadline kept, one row an entry, and what each picked for the gameweek. */
export const storeTiers = internalMutation({
  args: { ...weekArgs, held: v.array(v.object({ entry: v.id("entries"), tier: tierName })) },
  handler: async (ctx, { season, gameweek, held }): Promise<DeadlinePicks[]> => {
    const { settings } = (await ctx.db.get(season))!;
    const gameweeks = await gameweeksOf(ctx, season);
    const managers: DeadlinePicks[] = [];
    for (const { entry: id, tier } of held) {
      const entry = await ctx.db.get(id);
      if (entry === null) continue; // deleted since the table was read
      const kept = await tierOf(ctx, season, gameweek, id);
      if (kept === null) await ctx.db.insert("deadlineTiers", { season, gameweek, entry: id, tier });
      else await ctx.db.patch(kept._id, { tier });
      const captains = await captainsOf(ctx, entry, gameweeks, gameweek);
      // With no team he still holds the tier, so he counts in its total, with no Captain and no buff (spec/08).
      const buff = captains && (await playedBuff(ctx, id, gameweek, settings.buffs));
      managers.push({ tier, captains: captains ?? [], buff: buff?.name ?? null });
    }
    return managers;
  },
});

/** A gameweek's ten rows kept, once: its count is what the deadline saw, so a second at the same time changes nothing. */
export const storeTierPicks = internalMutation({
  args: { ...weekArgs, rows: v.array(tierPicksRow) },
  handler: async (ctx, row): Promise<null> => {
    if ((await countOf(ctx, row.season, row.gameweek)) === null) await ctx.db.insert("tierPicks", row);
    return null;
  },
});

type StoredTier = Doc<"tierPicks">["rows"][number];

/** A tier's row as read: its Captain by the name he is shown by now (`pickName`), beside the handle he is kept by. */
type TierRow = Omit<StoredTier, "captain"> & { captain: (NonNullable<StoredTier["captain"]> & { name: string }) | null };

/** A gameweek's ten rows, Challenger to Iron, and the tier the reader held at its deadline, null for one who
 *  held none or isn't signed in. Null before gameweek 2 and before the deadline, as the Captain column
 *  (spec/08), and until the deadline's count has run. With no gameweek named, the last one counted. */
export const tierPicksOf = query({
  args: { ...seasonArgs, gameweek: v.optional(v.number()) },
  handler: async (ctx, { competition, year, gameweek: named }): Promise<{ gameweek: number; rows: TierRow[]; mine: TierName | null } | null> => {
    const season = (await findSeason(ctx, competition, year))?.season._id;
    if (season === undefined) return null;
    const count = named === undefined ? await lastCountOf(ctx, season) : await countOf(ctx, season, named);
    if (count === null) return null;
    const { gameweek } = count;
    if (!deadlinePassed((await gameweekOf(ctx, season, gameweek)).deadline, await now(ctx))) return null;
    const account = await signedInAccount(ctx);
    const reader = account === null ? null : await entryOf(ctx, account, season);
    const mine = reader === null ? null : await tierOf(ctx, season, gameweek, reader._id);
    // Each Captain on the counted gameweek's roster, as the Captain column puts him (`weekCaptains`), so one moved
    // since he was saved shows his team that week; one the split didn't price keeps the team he was saved with.
    const { roster } = await marketAt(ctx, season, gameweek);
    const rows = await Promise.all(
      count.rows.map(async ({ captain, ...row }) => ({
        ...row,
        captain: captain && { ...captain, team: roster.get(pricedPickKey(captain))?.teamId ?? captain.team, name: await pickName(ctx, { competition, year }, pickOfPrice(captain)) },
      })),
    );
    return { gameweek, rows, mine: mine === null || mine.tier === "unranked" ? null : mine.tier };
  },
});

const tierOf = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number, entry: Id<"entries">) =>
  ctx.db
    .query("deadlineTiers")
    .withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek).eq("entry", entry))
    .unique();

/** Whether any manager of the season scored a gameweek before `gameweek`. */
const anyPlayedBefore = async (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  (await ctx.db
    .query("entries")
    .withIndex("by_firstGameweek", (q) => q.eq("season", season).lt("firstGameweek", gameweek))
    .first()) !== null;

const countOf = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db
    .query("tierPicks")
    .withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek))
    .unique();

/** The season's newest count; a gameweek is counted only once its deadline has passed. */
const lastCountOf = (ctx: QueryCtx, season: Id<"seasons">) =>
  ctx.db
    .query("tierPicks")
    .withIndex("by_gameweek", (q) => q.eq("season", season))
    .order("desc")
    .first();

/** The entry's Captains for the gameweek: one, or two under Double Captain, from the squad standing
 *  then, carried over if unchanged. Null with no team saved for the split (spec/03). */
export async function captainsOf(ctx: QueryCtx, entry: Doc<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Promise<Pick[] | null> {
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
