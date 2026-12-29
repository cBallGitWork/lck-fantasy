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
export const leagueRemovals = defineTable({ league: v.id("leagues"), entry: v.id("entries") }).index("by_league", ["league", "entry"])
  // A deleted team's removals, found to go with it (convex/settings/deleting.ts).
  .index("by_entry", ["entry"]);

/** A league's table on one tab as last worked out (#762; convex/leagues/tableStore.ts): `season`, a split's (`split-2`), or on
 *  Overall's grouped split Legend's or Rise's. `build` names its rows, all written before the table swaps to them; `upTo`
 *  is the latest gameweek it counts, null before it counts one; `size` the managers ranked on it and `members` the league's. */
export const leagueTableBuilds = defineTable({
  season: v.id("seasons"),
  league: v.id("leagues"),
  tab: v.string(),
  build: v.string(),
  /** When the points it ranks were read: an older build never replaces a newer one. */
  builtAt: v.number(),
  upTo: v.union(v.number(), v.null()),
  size: v.number(),
  members: v.number(),
  /** The managers ranked on the table a gameweek before `upTo`, whose ranks its moves are from; none on a table kept
   *  before it was counted, until it is kept again. */
  before: v.optional(v.number()),
})
  .index("by_tab", ["league", "tab"])
  .index("by_season", ["season"]);

/** One manager's row in a table's build: the rank, the places moved since the table a gameweek earlier (null for one not on
 *  it), the last counted gameweek's points, the total, and on Legend's and Rise's the split's points beside the season's. */
export const leagueRows = defineTable({
  season: v.id("seasons"),
  league: v.id("leagues"),
  tab: v.string(),
  build: v.string(),
  entry: v.id("entries"),
  rank: v.number(),
  move: v.union(v.number(), v.null()),
  week: v.number(),
  total: v.number(),
  split: v.optional(v.number()),
})
  .index("by_rank", ["league", "tab", "build", "rank"])
  .index("by_build_entry", ["league", "tab", "build", "entry"])
  // A deleted team's rows in every build, those still being written too (convex/settings/deleting.ts; #1148).
  .index("by_entry", ["entry"])
  .index("by_season", ["season"]);
