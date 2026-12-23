// The admin alerts table (convex/admin/alerts.ts), held apart from schema.ts.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { literals } from "../helpers";
import { ALERT_KINDS } from "./alertKinds";

const ALERT_EMAIL_STATES = ["pending", "sent", "failed"] as const;

/** What an admin must fix, never a silent gap (spec/11, Live). */
export const alerts = defineTable({
  at: v.number(),
  /** The end of the match day it was raised on, in its region's zone: one email per region a day. */
  matchDayEnd: v.number(),
  /** The region it belongs to (alerts.ts's `AlertHome`). Optional only for rows stored before it was
   *  kept: those join no region's day. */
  region: v.optional(v.string()),
  /** Its email, when it booked one: `pending` while it is tried, `sent` once it got through, so its
   *  region's match day emails no more, and `failed` when every try failed (spec/11, Live). */
  email: v.optional(literals(ALERT_EMAIL_STATES)),
  /** alertKinds.ts's `NewAlert`. Unset `closedAt` is open. */
  kind: literals(ALERT_KINDS),
  message: v.string(),
  names: v.array(v.string()),
  season: v.optional(v.id("seasons")),
  closedAt: v.optional(v.number()),
})
  .index("by_region_matchDayEnd", ["region", "matchDayEnd"])
  .index("by_kind_at", ["kind", "at"])
  .index("by_closedAt", ["closedAt"])
  .index("by_season_kind", ["season", "kind"]);
