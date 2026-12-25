// Removing an offensive team name (spec/09, Signing up; Craig, 30 Nov 2026): an admin resets it to a
// plain stand-in, such as `Team 48213`, as FPL. The manager can rename it in Settings. A hangul
// banner is moderated like team names (spec/12, Settings; spec/13): being optional, it is cleared,
// and Profile shows just the team name until the manager sets a new one. An offensive private league is
// renamed (spec/08; Craig, 8 Dec 2026).
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, type MutationCtx } from "../_generated/server";
import { leagueName } from "../leagues/privateLeagues";
import { requireSeasonById } from "../world/season";
import { requireAdmin } from "./access";

/** The stand-in's number runs from this to `STAND_IN_TOP` less one: always five digits. */
const STAND_IN_BOTTOM = 10_000;
const STAND_IN_TOP = 100_000;

/** A plain stand-in team name, such as `Team 48213`, its number from `random` (0 to under 1). */
export function standInName(random: () => number): string {
  return `Team ${STAND_IN_BOTTOM + Math.floor(random() * (STAND_IN_TOP - STAND_IN_BOTTOM))}`;
}

/** Checks the caller is an admin and that the entry is still there. */
async function adminEntry(ctx: MutationCtx, entry: Id<"entries">): Promise<void> {
  await requireAdmin(ctx);
  if ((await ctx.db.get(entry)) === null) throw new Error(`Entry ${entry} is gone.`);
}

/** An admin resets an entry's offensive team name to a stand-in and gets the new name back. */
export const resetTeamName = mutation({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await adminEntry(ctx, entry);
    const teamName = standInName(Math.random);
    await ctx.db.patch(entry, { teamName });
    return teamName;
  },
});

/** An admin clears an entry's offensive hangul banner. */
export const clearBanner = mutation({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await adminEntry(ctx, entry);
    await ctx.db.patch(entry, { banner: undefined });
  },
});

/** An admin renames an offensive private league, checked as its maker's name is; every member sees it. */
export const renameLeague = mutation({
  args: { league: v.id("leagues"), name: v.string() },
  handler: async (ctx, { league, name }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(league);
    if (row?.kind !== "private") throw new Error(`No private league ${league}.`);
    const { season } = await requireSeasonById(ctx, row.season, `League ${league}`);
    const stored = leagueName(name, season.settings);
    await ctx.db.patch(league, { name: stored });
    return stored;
  },
});
