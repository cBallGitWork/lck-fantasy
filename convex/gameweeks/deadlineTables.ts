// What is stored once at a gameweek's deadline, held apart from schema.ts: each entry's tier then, and
// the price move run straight after it. Overall's Captains and buffs by tier stay in schema.ts, as
// their row names a pick by schema.ts's `pricedPick`.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { literals } from "../helpers";
import { TIER_NAMES } from "../leagues/tiers";

export const tierName = literals(TIER_NAMES);

/** The tier each entry held at a gameweek's deadline, kept as it was when the tier later moves:
 *  Unranked until gameweek 1 is final (spec/08). */
export const deadlineTiers = defineTable({
  season: v.id("seasons"),
  gameweek: v.number(),
  entry: v.id("entries"),
  tier: v.union(tierName, v.literal("unranked")),
}).index("by_gameweek", ["season", "gameweek", "entry"]);

/** A gameweek's price move, run once straight after its deadline (spec/02, Price moves;
 *  convex/squads/priceMoveStore.ts): how many prices it moved, or null at a deadline that moves none,
 *  such as a split's first. */
export const priceMoves = defineTable({
  season: v.id("seasons"),
  gameweek: v.number(),
  at: v.number(),
  moved: v.union(v.number(), v.null()),
}).index("by_gameweek", ["season", "gameweek"]);
