// Each entry's Overall group in Split 2, held apart from schema.ts (spec/08, Legend and Rise; ./overallGroups.ts).
import { defineTable } from "convex/server";
import { v } from "convex/values";

/** Legend or Rise, as convex/leagues/tables.ts's OverallGroup. */
export const overallGroup = v.union(v.literal("legend"), v.literal("rise"));

/** An entry's group, kept as Split 1's last gameweek turns final. An entry with none, as one who joined in Split 2, is Rise. */
export const overallGroups = defineTable({ season: v.id("seasons"), entry: v.id("entries"), group: overallGroup })
  .index("by_entry", ["entry"])
  .index("by_group", ["season", "group"]);
