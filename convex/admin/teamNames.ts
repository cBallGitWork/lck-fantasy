// Removing an offensive team name (spec/09, Signing up; Craig, 30 Nov 2026): an admin resets it to a
// plain stand-in, such as `Team 48213`, as FPL. The manager can rename it in Settings.
import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { adminPassword, requireAdmin } from "./access";

/** The stand-in's number runs from this to `STAND_IN_TOP` less one: always five digits. */
const STAND_IN_BOTTOM = 10_000;
const STAND_IN_TOP = 100_000;

/** A plain stand-in team name, such as `Team 48213`, its number from `random` (0 to under 1). */
export function standInName(random: () => number): string {
  return `Team ${STAND_IN_BOTTOM + Math.floor(random() * (STAND_IN_TOP - STAND_IN_BOTTOM))}`;
}

/** An admin resets an entry's offensive team name to a stand-in and gets the new name back. */
export const resetTeamName = mutation({
  args: { password: adminPassword, entry: v.id("entries") },
  handler: async (ctx, { password, entry }) => {
    requireAdmin(password);
    const row = await ctx.db.get(entry);
    if (row === null) throw new Error(`Entry ${entry} is gone.`);
    const teamName = standInName(Math.random);
    await ctx.db.patch(entry, { teamName });
    return teamName;
  },
});
