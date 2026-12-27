// The tables sign-up writes (convex/signIn/store.ts): managers, their writes and the closed tests' invites, held apart from schema.ts.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { TEST_MANAGER_STYLES } from "../admin/testManagers";
import { literals } from "../helpers";
import { writeKind } from "./writeLimits";

/** A signed-up person, one per account, whatever regions they play in. */
export const managers = defineTable({
  /** The signed-in account: Google or Discord, through Convex Auth (spec/09). */
  account: v.string(),
  /** The account's, set once, in every region (spec/16, One account, two regions). */
  country: v.string(),
  /** When the manager ticked the Terms and Privacy, and which version (spec/09). */
  agreed: v.object({ at: v.number(), version: v.string() }),
  /** The time zone picked in Settings, in every region; unset, every time shows in the browser's (spec/12, Settings). */
  timeZone: v.optional(v.string()),
  /** The emails asked for in Settings, in every region; unset, both are off, as by default (spec/12, Settings). */
  emails: v.optional(v.object({ deadlineReminder: v.boolean(), weeklyRecap: v.boolean() })),
  /** A test manager's made-up name; unset for a real manager, whose own name is never kept (Craig, 24 Dec 2026). */
  name: v.optional(v.string()),
  /** A test manager's style (spec/10, The road to launch); unset for a real manager. Nothing a
   *  manager reads says test manager (#400). */
  testStyle: v.optional(literals(TEST_MANAGER_STYLES)),
}).index("by_account", ["account"]);

/** Each account's writes in its limits' last window (convex/signIn/writeLimits.ts, #617). */
export const accountWrites = defineTable({ account: v.string(), kind: writeKind, at: v.number() }).index("by_account", ["account", "kind", "at"]);

/** A personal invite to the closed tests, one person each (spec/10, The road to launch). */
export const invites = defineTable({
  code: v.string(),
  /** Who Craig made it for, as he wrote it. */
  for: v.string(),
  /** The account that signed up with it, and when; unset while unused. */
  used: v.optional(v.object({ account: v.string(), at: v.number() })),
})
  .index("by_code", ["code"])
  .index("by_account", ["used.account"]);
