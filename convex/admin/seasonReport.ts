// The end-of-season report (spec/10, The road to launch, step 1; Craig, 19 Nov 2026, #401): the alerts
// left open by kind, the points mismatches the check raised, and the price spread and moves. Read from
// the stored season on the admin section's Report tab, which opens on the season being played and has a
// picker for the sim and past seasons (spec/15, Craig, 10 Dec 2026).
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import { competitionByName, priceRowsOf } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { MS_PER_WEEK } from "../../shared/time";
import { requireAdmin } from "./access";
import type { AlertKind } from "./alertKinds";
import { mismatchCount, openAlertCounts } from "./alerts";
import { now } from "./clock";
import { priceSpread, type PriceSpread } from "./priceSpread";

/** One of the competition's stored seasons, as the picker offers it: `LCK 2026`, the sim's marked. */
export interface SeasonChoice {
  year: number;
  label: string;
  sim: boolean;
}

export interface SeasonReport {
  /** `LCK 2027`, or null before the competition has a season. */
  season: string | null;
  /** The reported season's year, or null with no season. */
  year: number | null;
  /** Every stored season of the competition, newest first. */
  seasons: SeasonChoice[];
  openAlerts: Record<AlertKind, number>;
  mismatches: number;
  prices: PriceSpread;
}

/** Whether a season is over at `at`: a week has passed since its last deadline, its last week played. One with no weeks yet is to come. */
async function isOver(ctx: QueryCtx, season: Doc<"seasons">, at: number): Promise<boolean> {
  const last = await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season._id)).order("desc").first();
  return last !== null && last.deadline + MS_PER_WEEK <= at;
}

/**
 * The season being played (spec/15): the oldest not yet over by the clock (the sim's on the sim, as its clock is in 2026; the real
 * site's next on the real one, 2026 being over), else the newest. `seasons` are oldest first.
 */
async function beingPlayed(ctx: QueryCtx, seasons: readonly Doc<"seasons">[]): Promise<Doc<"seasons"> | null> {
  const at = await now(ctx);
  for (const season of seasons) if (!(await isOver(ctx, season, at))) return season;
  return seasons.at(-1) ?? null;
}

/** The report on one of the competition's seasons: `year`'s, else the season being played. A year it has no season for is said, never another season's report. */
export const seasonReport = query({
  args: { competition: v.string(), year: v.optional(v.number()) },
  handler: async (ctx, { competition: name, year }): Promise<SeasonReport> => {
    await requireAdmin(ctx);
    const alerts = { openAlerts: await openAlertCounts(ctx), mismatches: await mismatchCount(ctx) };
    const competition = await competitionByName(ctx, name);
    const stored = competition === null ? [] : await ctx.db.query("seasons").withIndex("by_competition", (q) => q.eq("competition", competition._id)).collect();
    const label = (y: number) => `${name} ${y}`;
    const seasons = stored.map((s) => ({ year: s.year, label: label(s.year), sim: name === SIM_PLAN.league && s.year === SIM_PLAN.year })).reverse();
    const season = year === undefined ? await beingPlayed(ctx, stored) : stored.find((s) => s.year === year);
    if (season === undefined) throw new Error(`${name} has no ${year} season stored`);
    if (season === null) return { season: null, year: null, seasons, ...alerts, prices: priceSpread([], []) };
    const gameweeks = await gameweeksOf(ctx, season._id);
    const prices = await priceRowsOf(ctx, season._id);
    return { season: label(season.year), year: season.year, seasons, ...alerts, prices: priceSpread(prices, gameweeks.map((gw) => gw.number)) };
  },
});
