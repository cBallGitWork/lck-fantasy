// Each entry's points for a gameweek, stored (#622): what every league ranks on, for the season and
// each split (spec/08, Tables). A gameweek is scored a page of entries at a time, each page its own
// scheduled run, so 1,000 managers stay inside Convex's per-function read limit; a re-score after a
// rule change or a corrected stat overwrites each row, never adds a second.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "./gameweek";
import { sum } from "../../shared/sum";
import { ENTRIES_PER_PAGE, storedGameweek, weekTotal } from "./pointsStore";

/**
 * One page of `gameweek`'s entries scored and stored from `cursor`, then the next page in its own
 * run until the last. Every entry on a page gets a row, one whose team doesn't score yet a 0, as a
 * league table needs a row for each member (convex/leagues/tables.ts). The row's state is its
 * gameweek's: final once the gameweek is, else live. With `thenCheck` (the sim's presses), the last
 * page hands on to the sim's check of the rows just stored (convex/admin/seasonCheck.ts, #401).
 */
export const storeGameweekPoints = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), cursor: v.union(v.string(), v.null()), thenCheck: v.optional(v.boolean()) },
  handler: async (ctx, { season, gameweek, cursor, thenCheck }) => {
    const stored = await storedGameweek(ctx, season, gameweek, { cursor, numItems: ENTRIES_PER_PAGE });
    const state = stored.state === "final" ? "final" : "live";
    for (const { _id: entry } of stored.entries) {
      const scored = stored.weeks.get(entry);
      const hitPoints = scored === undefined ? 0 : scored.week.hits * stored.rules.hitPoints;
      const points = scored === undefined ? 0 : weekTotal(scored.week, stored.games, stored.rules);
      const row = { season, entry, gameweek, points, hitPoints, state } as const;
      const existing = await ctx.db
        .query("entryGameweeks")
        .withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek))
        .unique();
      if (existing === null) await ctx.db.insert("entryGameweeks", row);
      else await ctx.db.replace(existing._id, row);
    }
    if (!stored.isDone) {
      await ctx.scheduler.runAfter(0, internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: stored.continueCursor, thenCheck });
    } else if (thenCheck === true) {
      await ctx.scheduler.runAfter(0, internal.admin.seasonCheck.checkGameweek, { season, gameweek, cursor: null });
    }
    return { stored: stored.entries.length, isDone: stored.isDone };
  },
});

/** An entry's season total and each split's, in split order; a split with no stored gameweek is 0. */
export interface EntryTotals {
  season: number;
  splits: { split: number; points: number }[];
}

/** Totals from an entry's stored gameweeks and its season's gameweeks, for each one's split. */
export function pointsTotals(rows: readonly Pick<Doc<"entryGameweeks">, "gameweek" | "points">[], gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "split">[]): EntryTotals {
  const splitOf = new Map(gameweeks.map((gameweek) => [gameweek.number, gameweek.split]));
  const splits = [...new Set(gameweeks.map((gameweek) => gameweek.split))].sort((a, b) => a - b);
  return {
    season: sum(rows.map((row) => row.points)),
    splits: splits.map((split) => ({ split, points: sum(rows.filter((row) => splitOf.get(row.gameweek) === split).map((row) => row.points)) })),
  };
}

/** An entry's season total and each split's, read from its stored gameweeks. */
export async function entryTotals(ctx: QueryCtx, entry: Doc<"entries">): Promise<EntryTotals> {
  const rows = await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
  return pointsTotals(rows, await gameweeksOf(ctx, entry.season));
}

/** The gameweeks a stretch of the clock from `from` to `to` played games in: each whose deadline is
 *  by `to` and whose next deadline is after `from`. */
export function gameweeksPlayed(gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline">[], from: number, to: number): number[] {
  const sorted = [...gameweeks].sort((a, b) => a.number - b.number);
  return sorted.filter((gameweek, i) => gameweek.deadline <= to && (sorted[i + 1]?.deadline ?? Number.POSITIVE_INFINITY) > from).map((gameweek) => gameweek.number);
}
