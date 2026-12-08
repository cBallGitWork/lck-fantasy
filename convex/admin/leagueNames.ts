// Renaming an offensive private league (spec/08, Private leagues; #652): an admin gives it a new name,
// checked as its maker's is, and every member sees it. Moderated like team names (teamNames.ts).
import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { leagueName } from "../leagues/leagueName";
import { adminPassword, requireAdmin } from "./access";

/** An admin renames a private league and gets the stored name back. */
export const renameLeague = mutation({
  args: { password: adminPassword, league: v.id("leagues"), name: v.string() },
  handler: async (ctx, { password, league, name }) => {
    requireAdmin(password);
    const row = await ctx.db.get(league);
    if (row === null || row.kind !== "private") throw new Error(`No private league ${league}.`);
    const stored = await leagueName(ctx, row.season, name);
    await ctx.db.patch(league, { name: stored });
    return stored;
  },
});
