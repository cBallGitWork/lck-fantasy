// Every manager's Captains and transfers for a gameweek, counted as each save is made (convex/squads/weekPicks.ts), held
// apart from schema.ts: All managers on Home reads them (spec/12, Home), never every manager's squad.
import { defineTable } from "convex/server";
import { v } from "convex/values";

/** One pick's counts in a gameweek, by `pickKey`. A gameweek has rows only once something in it changed; until then it
 *  stands as the latest earlier week of its split that has them, its saved Captains carried and nothing else. */
export const weekPicks = defineTable({
  season: v.id("seasons"),
  gameweek: v.number(),
  key: v.string(),
  /** Managers whose saved squad has him as Captain: one a manager, so their sum is how many have a team for the week. */
  saved: v.number(),
  /** Under Limitless, the week's own squad's Captain less the saved one's, so the Captain who plays counts (spec/06). */
  limitless: v.number(),
  /** Managers with him as Double Captain's second Captain (spec/04). */
  second: v.number(),
  /** Transfers in and out for the gameweek, an Undo taking its own back off (spec/03). */
  bought: v.number(),
  sold: v.number(),
  /** Teams deleted while no week was open that had him as their saved Captain: this week keeps them, the week it carries
   *  into leaves them out (#1329). None on a row from before. */
  gone: v.optional(v.number()),
}).index("by_gameweek", ["season", "gameweek", "key"]);
