// The sim's check (spec/10, The road to launch, step 1): each test manager's gameweek, as the game
// scored it, against the backtest scorer's re-derivation. Any difference, exact to the point, in his
// week total, a pick's game points, or the Captain's or the buff's share is a mismatch, one alert
// each (Craig, 19 Nov 2026, #401). It runs after each sim press, on every gameweek the press scored.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { weekOfSeason, type SeasonSplits } from "../../shared/weekNames";
import { bookNext, pressArg } from "../gameweeks/entryGameweeks";
import { gameweeksOf } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE, squadGames, storedGameweek } from "../gameweeks/pointsStore";
import { scoreWeek, type WeekScore } from "../gameweeks/weekPoints";
import type { NewAlert } from "./alertKinds";
import { openAlerts, raiseAlerts, type AlertHome } from "./alerts";
import { rederiveWeek } from "./backtestScorer";

type MismatchPart = "total" | "gamePoints" | "captainShare" | "buffShare";

export interface Mismatch {
  manager: string;
  gameweek: number;
  part: MismatchPart;
  /** The pick and his game, by number in the week, for `gamePoints`. */
  pick?: string;
  game?: number;
  /** What the game gave, and what the backtest scorer gives; null where one has no such game. */
  app: number | null;
  backtest: number | null;
}

/** The game's score of a week, its total as stored: null when no row was stored. */
type AppScore = Omit<WeekScore, "total"> & { total: number | null };

/** Every difference between the game's score and the backtest's, total first. */
export function weekMismatches(manager: string, gameweek: number, app: AppScore, backtest: WeekScore): Mismatch[] {
  const found: Mismatch[] = [];
  const differs = (part: Exclude<MismatchPart, "gamePoints">) => {
    if (app[part] !== backtest[part]) found.push({ manager, gameweek, part, app: app[part], backtest: backtest[part] });
  };
  differs("total");
  for (const pick of new Set([...app.gamePoints.keys(), ...backtest.gamePoints.keys()])) {
    const ours = app.gamePoints.get(pick) ?? [];
    const theirs = backtest.gamePoints.get(pick) ?? [];
    for (let i = 0; i < Math.max(ours.length, theirs.length); i++) {
      const [a, b] = [ours[i] ?? null, theirs[i] ?? null];
      if (a !== b) found.push({ manager, gameweek, part: "gamePoints", pick, game: i + 1, app: a, backtest: b });
    }
  }
  differs("captainShare");
  differs("buffShare");
  return found;
}

const PART_LINE: Record<MismatchPart, string> = {
  total: "week total",
  gamePoints: "game points",
  captainShare: "Captain's share",
  buffShare: "buff's share",
};

/** A mismatch as an admin alert, its week named as the managers read it in `season` (spec/10, Gameweeks):
 *  `Faker fan, Split 2 Week 1: week total 47 in the game, 46 in the backtest.` */
export function mismatchAlert(m: Mismatch, season: SeasonSplits): NewAlert {
  const what = m.pick === undefined ? PART_LINE[m.part] : `${m.pick} game ${m.game}'s ${PART_LINE[m.part]}`;
  const value = (n: number | null) => (n === null ? "missing" : String(n));
  const week = weekOfSeason(m.gameweek, season);
  return {
    kind: "pointsMismatch",
    message: `${m.manager}, ${week}: ${what} ${value(m.app)} in the game, ${value(m.backtest)} in the backtest.`,
    names: [m.manager, week, ...(m.pick === undefined ? [] : [m.pick])],
  };
}

/** Raises one alert per mismatch in `season`, for the competition's region, unless the same one stands open: a
 *  week checked again after each press is one row while it stays wrong. */
export async function raiseMismatches(ctx: MutationCtx, mismatches: readonly Mismatch[], season: Id<"seasons">, home: AlertHome): Promise<void> {
  if (mismatches.length === 0) return;
  const stored = await ctx.db.get(season);
  if (stored === null) throw new Error(`No season ${season} to raise its points mismatches in.`);
  const named = { splits: stored.splits, gameweeks: await gameweeksOf(ctx, season) };
  const raised = new Set((await openAlerts(ctx)).filter((alert) => alert.kind === "pointsMismatch" && alert.season === season).map((alert) => alert.message));
  const fresh: NewAlert[] = [];
  for (const m of mismatches) {
    const alert = { ...mismatchAlert(m, named), season };
    if (raised.has(alert.message)) continue;
    raised.add(alert.message);
    fresh.push(alert);
  }
  await raiseAlerts(ctx, fresh, home);
}

/**
 * One page of `gameweek`'s test managers checked from `cursor`, then the next page in its own run: the
 * points stored for each (convex/gameweeks/finishWeek.ts, which runs it after storing them on a
 * sim press) and the game's scoring of his week, against the backtest scorer's. The last page books
 * what is left of the press (`then`). Pages match the
 * store's, so a season of 1,000 stays inside Convex's per-function read limit.
 */
export const checkGameweek = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), cursor: v.union(v.string(), v.null()), then: v.optional(pressArg) },
  handler: async (ctx, { season, gameweek, cursor, then }): Promise<{ checked: number; mismatches: number; isDone: boolean }> => {
    const stored = await storedGameweek(ctx, season, gameweek, { cursor, numItems: ENTRIES_PER_PAGE });
    const weekFinal = stored.state === "final";
    const found: Mismatch[] = [];
    let checked = 0;
    for (const { entry, week } of stored.weeks.values()) {
      if ((await ctx.db.get(entry.manager))?.testStyle === undefined) continue;
      const row = await ctx.db
        .query("entryGameweeks")
        .withIndex("by_entry", (q) => q.eq("entry", entry._id).eq("gameweek", gameweek))
        .unique();
      const games = squadGames(week.squad, stored.games);
      const app = { ...scoreWeek(week, games, stored.rules, weekFinal), total: row?.points ?? null };
      found.push(...weekMismatches(week.manager, gameweek, app, rederiveWeek(week, games, stored.rules, weekFinal)));
      checked++;
    }
    await raiseMismatches(ctx, found, season, stored.competition);
    if (!stored.isDone) await ctx.scheduler.runAfter(0, internal.admin.seasonCheck.checkGameweek, { season, gameweek, cursor: stored.continueCursor, then });
    else if (then !== undefined) await bookNext(ctx, season, then);
    return { checked, mismatches: found.length, isDone: stored.isDone };
  },
});
