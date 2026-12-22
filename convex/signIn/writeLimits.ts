// How often one account may write (#617; Craig, 8 Dec 2026): four limits, each a count over a number of
// hours, held in the season's settings so Craig can tune them. A write over its limit is refused and
// not counted; a refused write of any kind rolls its count back with it.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { literals } from "../helpers";
import { refuse } from "../refusal";
import { MS_PER_HOUR } from "../../shared/time";

/** What a write counts towards: squad saves (Pick Team, buffs, Settings' favourite team and country),
 *  transfer confirms and undos, league writes (make, join, rename, remove, delete, leave) and new teams. */
export const WRITE_KINDS = ["saves", "transfers", "leagues", "newTeams"] as const;
export type WriteKind = (typeof WRITE_KINDS)[number];
export const writeKind = literals(WRITE_KINDS);

/** One limit: at most `count` writes in any `perHours` hours. */
export const writeLimit = v.object({ count: v.number(), perHours: v.number() });
export type WriteLimit = { count: number; perHours: number };
export type WriteLimits = Record<WriteKind, WriteLimit>;

/** Why a write was refused: its kind's limit is reached until `retryAt`, in ms since the epoch. */
export type WriteRefusal = { rule: "tooManyWrites"; kind: WriteKind; retryAt: number };

/** When the next write is allowed, given the times of the writes still inside the window, oldest
 *  first: null when one more is within the limit now. */
export function retryAt(recent: readonly number[], { count, perHours }: WriteLimit): number | null {
  if (recent.length < count) return null;
  return recent[recent.length - count]! + perHours * MS_PER_HOUR;
}

/** When an account may next do what `rows` hold its past times of, oldest first: null when it may at
 *  `at`. The rows older than the limit's window are deleted as it goes, so the table holds only the
 *  last window's. */
export async function windowRetryAt(ctx: MutationCtx, rows: readonly (Doc<"accountWrites"> | Doc<"wrongCodes">)[], limit: WriteLimit, at: number): Promise<number | null> {
  const since = at - limit.perHours * MS_PER_HOUR;
  for (const row of rows) if (row.at <= since) await ctx.db.delete(row._id);
  return retryAt(rows.filter((row) => row.at > since).map((row) => row.at), limit);
}

/** Counts one of `account`'s writes at `at`, refused when its kind's limit is reached, and
 *  gives the count's row, which a caller may delete to uncount it. */
export async function countWrite(ctx: MutationCtx, account: string, kind: WriteKind, limits: WriteLimits, at: number) {
  const rows = await ctx.db
    .query("accountWrites")
    .withIndex("by_account", (q) => q.eq("account", account).eq("kind", kind))
    .collect();
  const retry = await windowRetryAt(ctx, rows, limits[kind], at);
  if (retry !== null) throw refuse<WriteRefusal>({ rule: "tooManyWrites", kind, retryAt: retry });
  return ctx.db.insert("accountWrites", { account, kind, at });
}
