// The test managers' tables, held apart from schema.ts.
import { defineTable } from "convex/server";
import { v } from "convex/values";

/** Each gameweek a season's test managers have made their week for, once (testManagerDeadline.ts). */
export const testManagerWeeks = defineTable({ season: v.id("seasons"), gameweek: v.number() }).index("by_gameweek", ["season", "gameweek"]);

/** A private league test managers made, with its set cases by test manager number (testManagerLeagues.ts). */
export const testManagerLeagues = defineTable({
  season: v.id("seasons"),
  league: v.id("leagues"),
  maker: v.number(),
  lateJoiner: v.optional(v.number()),
  removed: v.optional(v.number()),
  twin: v.optional(v.object({ source: v.number(), copy: v.number() })),
})
  .index("by_season", ["season"])
  .index("by_maker", ["season", "maker"]);
