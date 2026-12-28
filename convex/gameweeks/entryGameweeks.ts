// Each entry's points for a gameweek, stored (#622): what every league ranks on, for the season and
// each split (spec/08, Tables). A gameweek is scored a page of entries at a time, each page its own
// run, so 1,000 managers stay inside Convex's per-function read limit; a re-score after a
// rule change or a corrected stat overwrites each row, never adds a second. Each row keeps the tie
// chain's steps beside its points (#38).
import { v, type Infer } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { markPlaying } from "../admin/clock";
import { teamValue, type Prices } from "../squads/budget";
import { bankAtDeadline } from "../squads/storedWeek";
import { marketAt } from "../world/season";
import { gameweeksOf } from "./gameweek";
import { sum } from "../../shared/sum";
import { ENTRIES_PER_PAGE, storedGameweek, type ScoringEntry } from "./pointsStore";
import { tallyOf, type WeekTally } from "./weekFigures";
import { seriesPointsOf } from "./weekStats";
import { pickWeekPoints, scoreLineup, type PickWeekPoints, type ScoringRules } from "./weekPoints";

/** The row of an entry whose team doesn't score in the gameweek: a late joiner's before their
 *  first, or one with no team saved for the split yet (spec/03, Between the splits). Every
 *  member of a league needs one (convex/leagues/tables.ts). */
const NOT_SCORING = { points: 0, hitPoints: 0, transfers: 0, captainPoints: 0, teamValue: 0 };

/** An entry's scoring week as stored: its points after hits, what the hits took off, and the tie
 *  chain's steps (spec/08, Tables): its regular transfers, its Captains' points and its team's value
 *  at its deadline: the gameweek's prices, with the `bank` held then, the saved squad's in a Limitless week. Every pick has a price here: a squad is saved
 *  only with each pick priced (`budgetProblems`), a transfer only with its pick in priced
 *  (`bankAfterTransfers`), and a price row holds for every later gameweek
 *  until a newer one replaces it (`pricesFor`), so `teamValue` throws only on a data fault. */
function weekRow({ week, owned, regularTransfers }: ScoringEntry, bank: number | null, points: PickWeekPoints, rules: ScoringRules, prices: Prices, isFinal: boolean) {
  const { total, captainPoints } = scoreLineup(week, points, rules, isFinal);
  return {
    points: total,
    hitPoints: week.hits * rules.hitPoints,
    transfers: regularTransfers,
    captainPoints,
    teamValue: teamValue(owned, bank, prices),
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
    await ctx.scheduler.runAfter(0, internal.gameweeks.finishWeek.playWeek, { season, gameweek, then: { points, testManagers, finish } });
  } else if (testManagers) {
    await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season, then: { points, testManagers: false, finish } });
  } else if (finish !== undefined) {
    await ctx.scheduler.runAfter(0, internal.admin.sim.finishPress, finish);
  }
}

/** `bookNext` for an action, which can't write. */
export const bookLeft = internalMutation({
  args: { season: v.id("seasons"), left: pressArg },
  handler: async (ctx, { season, left }): Promise<null> => {
    await bookNext(ctx, season, left);
    return null;
  },
});

/** One page of `gameweek`'s entries scored and stored from `cursor`: convex/gameweeks/finishWeek.ts runs
 *  every page. Every entry on a page gets a row, one whose team doesn't score yet a 0, as a league table
 *  needs a row for each member (convex/leagues/tables.ts). On the gameweek's `last` storing, and any
 *  after it is final, the auto-subs are made and the row is final; until then it is live. The page's share
 *  of the week's figures goes back with it. */
export const storeGameweekPoints = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), cursor: v.union(v.string(), v.null()), last: v.optional(v.boolean()) },
  handler: async (ctx, { season, gameweek, cursor, last = false }): Promise<{ stored: number; tally: WeekTally; continueCursor: string; isDone: boolean }> => {
    const stored = await storedGameweek(ctx, season, gameweek, { cursor, numItems: ENTRIES_PER_PAGE });
    const isFinal = last || stored.state === "final";
    const { prices, roster } = await marketAt(ctx, season, gameweek);
    const points = pickWeekPoints(stored.games, stored.rules);
    for (const doc of stored.entries) {
      const entry = doc._id;
      const scored = stored.weeks.get(entry);
      const result = scored === undefined ? NOT_SCORING : weekRow(scored, await bankAtDeadline(ctx, stored.season, stored.gameweeks, doc, gameweek), points, stored.rules, prices, isFinal);
      const row = { season, entry, gameweek, state: isFinal ? ("final" as const) : ("live" as const), ...result };
      const existing = await entryGameweekOf(ctx, entry, gameweek);
      if (existing === null) await ctx.db.insert("entryGameweeks", row);
      else await ctx.db.replace(existing._id, row);
    }
    return { stored: stored.entries.length, tally: tallyOf(stored, points, seriesPointsOf(stored.series, stored.codes, roster, stored.rules), isFinal), continueCursor: stored.continueCursor, isDone: stored.isDone };
  },
});

/** An entry's season total and each split's, in split order; a split with no stored gameweek is 0. */
/** One entry's stored row for a gameweek; null until its points are stored. */
export const entryGameweekOf = (ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Doc<"entryGameweeks"> | null> =>
  ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique();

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
