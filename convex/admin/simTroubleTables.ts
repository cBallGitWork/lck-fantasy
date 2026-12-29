// The sim's feed trouble table (convex/admin/simTrouble.ts), held apart from schema.ts.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { rawRow } from "../feeds/gameTables";

/** One trouble a run throws (spec/15, Feed trouble), stored by the load. A press that reaches `at` throws it:
 *  the file's `rows` sent again, a Leaguepedia `page` landing, or players moving team (`moves`), each then
 *  `thrown`. A feed drop has no `at`: the replay of its `game` reads it. */
export const simTroubleFields = {
  /** What it is, as the plan names it, such as `corrected LOLTMNT01_366241`. */
  label: v.string(),
  at: v.optional(v.number()),
  /** The game whose replay drops its feed. */
  game: v.optional(v.string()),
  rows: v.optional(v.array(rawRow)),
  page: v.optional(v.object({ gameId: v.string(), key: v.string(), payload: v.any() })),
  moves: v.optional(v.array(v.object({ handle: v.string(), team: v.string() }))),
};

export const simTroubles = defineTable({ ...simTroubleFields, thrown: v.optional(v.boolean()) });
