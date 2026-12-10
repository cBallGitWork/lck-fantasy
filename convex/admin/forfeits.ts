// A forfeit (#661): the LCK awards a series with no game played, so neither feed has a game for it,
// and an admin enters it. Its coaches score the series' win and loss points with no games, and both
// teams' players played nothing, so the bench comes on for them (spec/05, The coach; spec/01, Auto-subs).
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation } from "../_generated/server";
import { forfeitSeries } from "../world/series";
import { teamRowsOf } from "../world/teams";
import { adminPassword, requireAdmin } from "./access";

/** An admin enters a forfeit: `winner` given the series `winnerGames` to 0 over `loser`, by team
 *  code, at the series' scheduled start. Returns the stored series. */
export const enterForfeit = mutation({
  args: { password: adminPassword, competition: v.string(), winner: v.string(), loser: v.string(), winnerGames: v.number(), at: v.number() },
  handler: async (ctx, { password, competition, winner, loser, winnerGames, at }): Promise<Id<"series">> => {
    requireAdmin(password);
    const { score, endedAt } = forfeitSeries(winner, loser, winnerGames, at);
    const rows = await teamRowsOf(ctx, competition, [winner, loser]);
    const teams = [rows.get(winner)!, rows.get(loser)!];
    const same = await ctx.db.query("series").withIndex("by_forfeitAt", (q) => q.eq("forfeitAt", at)).collect();
    if (same.some((one) => teams.every((team) => one.teams.includes(team)))) throw new Error(`${winner} v ${loser}'s forfeit at ${new Date(at).toISOString()} is already entered.`);
    return ctx.db.insert("series", { forfeitAt: at, teams, score, endedAt, settledStatsIn: true, waiting: [] });
  },
});
