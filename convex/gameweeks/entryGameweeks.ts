// Each entry's points for a gameweek, stored (#622): what every league ranks on, for the season and
// each split (spec/08, Tables). A gameweek is scored a page of entries at a time, each page its own
// scheduled run, so 1,000 managers stay inside Convex's per-function read limit; a re-score after a
// rule change or a corrected stat overwrites each row, never adds a second. Each row keeps the tie
// chain's steps beside its points (#38).
import { v, type Infer } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { markPlaying } from "../admin/clock";
import { teamValue, type Prices } from "../squads/budget";
import { bankAtDeadline } from "../squads/storedWeek";
import { pricesAt } from "../world/season";
import { endOf, gameweekIn, gameweeksOf } from "./gameweek";
import { sum } from "../../shared/sum";
import { ENTRIES_PER_PAGE, storedGameweek, type ScoringEntry } from "./pointsStore";
import { pickWeekPoints, scoreLineup, type PickWeekPoints, type ScoringRules } from "./weekPoints";

/** The row of an entry whose team doesn't score in the gameweek yet: a late joiner's before their
 *  first. Every member of a league needs one (convex/leagues/tables.ts). */
const NOT_SCORING = { points: 0, hitPoints: 0, transfers: 0, captainPoints: 0, teamValue: 0 };

/** An entry's scoring week as stored: its points after hits, what the hits took off, and the tie
 *  chain's steps (spec/08, Tables): its regular transfers, its Captains' points and its team's value
 *  at its deadline: the gameweek's prices, with the `bank` held then. Every pick has a price here: a squad is saved
 *  only with each pick priced (`budgetProblems`), a transfer only with its pick in priced
 *  (`bankAfterTransfers`), and a price row holds for every later gameweek
 *  until a newer one replaces it (`pricesFor`), so `teamValue` throws only on a data fault. */
function weekRow({ week, regularTransfers }: ScoringEntry, bank: number | null, points: PickWeekPoints, rules: ScoringRules, prices: Prices) {
  const { total, captainPoints } = scoreLineup(week, points, rules);
  return {
    points: total,
    hitPoints: week.hits * rules.hitPoints,
    transfers: regularTransfers,
    captainPoints,
    teamValue: teamValue(week.squad, bank, prices),
  };
}

/** What a sim press still has to do for a season, one job after another (#768): the gameweeks whose points
 *  to store and check, the test managers' week, then, for the season the press ends on, its `finish`:
 *  Play to end's next step in the competition `playOn`, or nothing more. */
export const pressArg = v.object({ points: v.array(v.number()), testManagers: v.boolean(), finish: v.optional(v.object({ playOn: v.union(v.string(), v.null()) })) });
export type PressLeft = Infer<typeof pressArg>;

/** Books the next of a press's jobs, each of which books the one after it once its last page is done, so
 *  no week is scored or played before the one before it is stored. */
export async function bookNext(ctx: MutationCtx, season: Id<"seasons">, { points: [gameweek, ...points], testManagers, finish }: PressLeft): Promise<void> {
  // Only the season the press ends on keeps it open: another's last job may come after the press is done.
  if (finish !== undefined) await markPlaying(ctx, true);
  if (gameweek !== undefined) {
    await ctx.scheduler.runAfter(0, internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: null, then: { points, testManagers, finish } });
  } else if (testManagers) {
    await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season, then: { points, testManagers: false, finish } });
  } else if (finish !== undefined) {
    await ctx.scheduler.runAfter(0, internal.admin.sim.finishPress, finish);
  }
}

/**
 * One page of `gameweek`'s entries scored and stored from `cursor`, then the next page in its own
 * run until the last. Every entry on a page gets a row, one whose team doesn't score yet a 0, as a
 * league table needs a row for each member (convex/leagues/tables.ts). The row's state is its
 * gameweek's: final once the gameweek is, else live. The last page marks the gameweek's points in, so no
 * league table counts a week part-way through its first storing (#758). With `then` (the sim's presses), the last page
 * hands on to the sim's check of the rows just stored (convex/admin/seasonCheck.ts, #401), which books what is left.
 */
export const storeGameweekPoints = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), cursor: v.union(v.string(), v.null()), then: v.optional(pressArg) },
  handler: async (ctx, { season, gameweek, cursor, then }): Promise<{ stored: number; isDone: boolean }> => {
    const stored = await storedGameweek(ctx, season, gameweek, { cursor, numItems: ENTRIES_PER_PAGE });
    const state = stored.state === "final" ? ("final" as const) : ("live" as const);
    const prices = await pricesAt(ctx, season, gameweek);
    const points = pickWeekPoints(stored.games, stored.rules);
    for (const doc of stored.entries) {
      const entry = doc._id;
      const scored = stored.weeks.get(entry);
      const result = scored === undefined ? NOT_SCORING : weekRow(scored, await bankAtDeadline(ctx, stored.season, stored.gameweeks, doc, gameweek), points, stored.rules, prices);
      const row = { season, entry, gameweek, state, ...result };
      const existing = await ctx.db
        .query("entryGameweeks")
        .withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek))
        .unique();
      if (existing === null) await ctx.db.insert("entryGameweeks", row);
      else await ctx.db.replace(existing._id, row);
    }
    const row = gameweekIn(stored.gameweeks, season, gameweek);
    if (stored.isDone && row.pointsIn !== true) await ctx.db.patch(row._id, { pointsIn: true });
    if (!stored.isDone) {
      await ctx.scheduler.runAfter(0, internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: stored.continueCursor, then });
    } else if (then !== undefined) {
      await ctx.scheduler.runAfter(0, internal.admin.seasonCheck.checkGameweek, { season, gameweek, cursor: null, then });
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
 *  by `to` and whose next deadline is after `from`. `gameweeks` come in number order. */
export function gameweeksPlayed(gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline">[], from: number, to: number): number[] {
  return gameweeks.filter((gameweek, i) => gameweek.deadline <= to && endOf(gameweeks[i + 1]) > from).map((gameweek) => gameweek.number);
}
