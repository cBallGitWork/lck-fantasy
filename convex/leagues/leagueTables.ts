// The leagues' tables (convex/leagues), held apart from schema.ts. Each league belongs to one season, so to one region.
// Overall, country and team leagues exist once each per season (spec/08; spec/16).
import { defineTable } from "convex/server";
import { v } from "convex/values";

export const leagues = defineTable(
  v.union(
    v.object({ season: v.id("seasons"), kind: v.literal("overall") }),
    v.object({ season: v.id("seasons"), kind: v.literal("country"), country: v.string() }),
    v.object({ season: v.id("seasons"), kind: v.literal("team"), team: v.id("teams") }),
    v.object({
      season: v.id("seasons"),
      kind: v.literal("private"),
      name: v.string(),
      code: v.string(),
      maker: v.id("entries"),
      /** The gameweek its scoring starts from, picked by its maker. */
      startGameweek: v.number(),
    }),
  ),
)
  .index("by_kind", ["season", "kind"])
  .index("by_country", ["season", "country"])
  .index("by_team", ["season", "team"])
  .index("by_code", ["code"])
  // An admin's search for a private league (convex/admin/teamNames.ts); the other kinds have no name, so none is found.
  .searchIndex("search_name", { searchField: "name", filterFields: ["season"] });

export const leagueEntries = defineTable({ league: v.id("leagues"), entry: v.id("entries") }).index("by_league", ["league", "entry"]).index("by_entry", ["entry"]);

/** Managers a private league's maker removed: they can't rejoin it (spec/08). */
export const leagueRemovals = defineTable({ league: v.id("leagues"), entry: v.id("entries") }).index("by_league", ["league", "entry"]);
