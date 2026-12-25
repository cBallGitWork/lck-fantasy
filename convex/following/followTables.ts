// Who follows whom, held apart from schema.ts (spec/14, Following; ./page.ts). A follow belongs to the person, so it
// covers both regions (spec/16, Profile and following): each names managers, never a season's entries.
import { defineTable } from "convex/server";
import { v } from "convex/values";

/** A follow, or while not `accepted` a request waiting: one row for each follower and followed. */
export const follows = defineTable({ follower: v.id("managers"), followed: v.id("managers"), accepted: v.boolean() })
  .index("by_follower", ["follower", "followed"])
  .index("by_followed", ["followed", "follower"]);

/** A manager who can't follow another until the block is undone. */
export const blocks = defineTable({ blocker: v.id("managers"), blocked: v.id("managers") })
  .index("by_blocker", ["blocker", "blocked"])
  .index("by_blocked", ["blocked"]);
