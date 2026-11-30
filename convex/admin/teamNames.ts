// Removing an offensive team name (spec/09, Signing up; Craig, 30 Nov 2026): an admin resets it to a
// plain stand-in, such as `Team 48213`, as FPL. The manager can rename it in Settings. A hangul
// banner is moderated like team names (spec/12, Settings; spec/13): being optional, it is cleared,
// and Profile shows just the team name until the manager sets a new one.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, type MutationCtx } from "../_generated/server";
import { adminPassword, requireAdmin } from "./access";

/** The stand-in's number runs from this to `STAND_IN_TOP` less one: always five digits. */
const STAND_IN_BOTTOM = 10_000;
const STAND_IN_TOP = 100_000;

/** A plain stand-in team name, such as `Team 48213`, its number from `random` (0 to under 1). */
export function standInName(random: () => number): string {
  return `Team ${STAND_IN_BOTTOM + Math.floor(random() * (STAND_IN_TOP - STAND_IN_BOTTOM))}`;
}

/** Checks the admin's password and that the entry is still there. */
async function adminEntry(ctx: MutationCtx, password: string, entry: Id<"entries">): Promise<void> {
  requireAdmin(password);
  if ((await ctx.db.get(entry)) === null) throw new Error(`Entry ${entry} is gone.`);
}

/** An admin resets an entry's offensive team name to a stand-in and gets the new name back. */
export const resetTeamName = mutation({
  args: { password: adminPassword, entry: v.id("entries") },
  handler: async (ctx, { password, entry }) => {
    await adminEntry(ctx, password, entry);
    const teamName = standInName(Math.random);
    await ctx.db.patch(entry, { teamName });
    return teamName;
  },
});

/** An admin clears an entry's offensive hangul banner. */
export const clearBanner = mutation({
  args: { password: adminPassword, entry: v.id("entries") },
  handler: async (ctx, { password, entry }) => {
    await adminEntry(ctx, password, entry);
    await ctx.db.patch(entry, { banner: undefined });
  },
});
