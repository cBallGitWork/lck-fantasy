// Each pick's counts for a gameweek, stored in one row (spec/12, Stats), held apart from schema.ts. A season of games
// is far more than one query may read, each with its Leaguepedia page, so Stats adds these up instead.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";

/** A pick's gameweek so far, its final series alone: how many managers' squads hold him, his games, series and points,
 *  and each line's count by its key, a line with none left out. `seriesWon` is a coach's. */
export const pickStats = v.object({
  key: v.string(),
  owners: v.number(),
  games: v.number(),
  series: v.number(),
  seriesWon: v.optional(v.number()),
  points: v.number(),
  lines: v.record(v.string(), v.number()),
});
export type PickStats = Infer<typeof pickStats>;

export const weekStats = defineTable({ season: v.id("seasons"), gameweek: v.number(), managers: v.number(), picks: v.array(pickStats) }).index("by_gameweek", ["season", "gameweek"]);
