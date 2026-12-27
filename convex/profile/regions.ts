// The regions a manager plays (spec/16, Profile and following): one profile per person, its top a half for each region
// with its team. Public, as the profile is.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { leagueOf, membershipsOf } from "../leagues/rows";
import { teamCodesOf } from "../world/teams";

/** A region the manager plays in the year: its season as the server's calls name it, the team there, and its Overall,
 *  whose table gives the half its tier and rank. */
export interface ManagerRegion {
  competition: string;
  year: number;
  entry: Id<"entries">;
  team: string;
  /** The favourite team's code in that region. */
  favouriteTeam: string;
  /** Null before the team is entered in its leagues. */
  overall: Id<"leagues"> | null;
}

/** Each region the manager an entry names plays in `year`, from any of their entries; null for an address naming nobody. */
export const managerRegions = query({
  args: { year: v.number(), manager: v.string() },
  handler: async (ctx, { year, manager: address }): Promise<ManagerRegion[] | null> => {
    const id = ctx.db.normalizeId("entries", address);
    const named = id && (await ctx.db.get(id));
    if (!named) return null;
    const entries = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", named.manager)).collect();
    const regions: ManagerRegion[] = [];
    for (const entry of entries) {
      const season = await ctx.db.get(entry.season);
      const competition = season && season.year === year ? await ctx.db.get(season.competition) : null;
      if (!competition) continue;
      const favouriteTeam = (await teamCodesOf(ctx, competition.name)).get(entry.favouriteTeam);
      if (favouriteTeam === undefined) throw new Error(`Entry ${entry._id}'s favourite team ${entry.favouriteTeam} isn't one of ${competition.name}'s.`);
      const leagues = await Promise.all((await membershipsOf(ctx, entry._id)).map((row) => leagueOf(ctx, row)));
      const overall = leagues.find((league) => league.kind === "overall")?._id ?? null;
      regions.push({ competition: competition.name, year, entry: entry._id, team: entry.teamName, favouriteTeam, overall });
    }
    return regions;
  },
});
