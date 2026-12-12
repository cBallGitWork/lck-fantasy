// Codes that join nothing (spec/08, Private leagues; Craig, 9 Dec 2026): after so many in an hour,
// Join pauses for that account until the hour is up, so nobody guesses their way into a league. Both
// numbers are the season's `wrongCodeLimit`. Held apart from schema.ts, as its table is this file's.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { retryAt, type WriteLimit } from "../signIn/writeLimits";
import { MS_PER_HOUR } from "../../shared/time";

/** Each account's codes that joined nothing, in its wrong-code window. */
export const wrongCodes = defineTable({ account: v.string(), at: v.number() }).index("by_account", ["account", "at"]);

/** When `account` may try a code again at `at`, in ms since the epoch: null while it may now. The
 *  codes older than the window are deleted as it goes, so the table holds only the last window's.
 *  No limit, as on a season stored before it, never pauses. */
export async function joinPausedUntil(ctx: MutationCtx, account: string, limit: WriteLimit | undefined, at: number): Promise<number | null> {
  if (limit === undefined) return null;
  const since = at - limit.perHours * MS_PER_HOUR;
  const rows = await ctx.db
    .query("wrongCodes")
    .withIndex("by_account", (q) => q.eq("account", account))
    .collect();
  for (const row of rows) if (row.at <= since) await ctx.db.delete(row._id);
  return retryAt(rows.filter((row) => row.at > since).map((row) => row.at), limit);
}

/** A code that joined nothing: no league has it, its maker removed this manager, or it is another
 *  region's league, named by its competition (spec/08). */
export type WrongCode = { rule: "noCode"; code: string } | { rule: "removed" } | { rule: "otherRegion"; competition: string };

/** Counts a code `account` tried at `at` that joined nothing, and says why it joined nothing:
 *  returned, never thrown, so the count is kept. */
export async function wrongCode(ctx: MutationCtx, account: string, at: number, why: WrongCode): Promise<{ wrong: WrongCode }> {
  await ctx.db.insert("wrongCodes", { account, at });
  return { wrong: why };
}
