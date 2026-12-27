// The end-of-season report (spec/10, The road to launch, step 1; Craig, 19 Nov 2026, #401): the season's
// alerts left open by kind, and the site's own, the points mismatches the check raised, and the price spread and moves. Read from
// a stored season on the admin section's Report tab: the season being played, or one its picker names
// (spec/15; Craig, 10 Dec 2026).
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import { competitionByName, priceRowsOf } from "../world/season";
import { SIM_PLAN } from "../world/simSeason";
import { requireAdmin } from "./access";
import { mismatchCount, openAlertCounts, type AlertCounts } from "./alerts";
import { isSim } from "./clock";
import { priceSpread, type PriceSpread } from "./priceSpread";

/** One of the competition's stored seasons, as the picker lists it: the simulated season is marked. */
export interface ReportSeason {
  year: number;
  sim: boolean;
}

export interface SeasonReport {
  /** `LCK 2027`, or null before the competition has a season. */
  season: string | null;
  /** The year reported on, or null before the competition has a season. */
  year: number | null;
  /** Every season the competition has stored, newest first: the picker's choices. */
  seasons: ReportSeason[];
  /** The season's alerts still open, and those of no season, such as a page that broke. */
  openAlerts: AlertCounts;
  siteAlerts: AlertCounts;
  mismatches: number;
  prices: PriceSpread;
}

/** Whether a competition's season is the simulated one (data/lck/2026's plan). */
const isSimSeason = (name: string, year: number) => name === SIM_PLAN.league && year === SIM_PLAN.year;

/** The season being played, from `stored` newest first: on the sim's deployment the simulated season where it is stored, else the newest. */
export function seasonBeingPlayed<S extends { year: number }>(name: string, stored: readonly S[], sim: boolean): S | undefined {
  return (sim ? stored.find((s) => isSimSeason(name, s.year)) : undefined) ?? stored[0];
}

/** A competition's stored seasons, newest first; none before it is loaded. */
async function storedSeasons(ctx: QueryCtx, name: string): Promise<Doc<"seasons">[]> {
  const competition = await competitionByName(ctx, name);
  if (competition === null) return [];
  return ctx.db
    .query("seasons")
    .withIndex("by_competition", (q) => q.eq("competition", competition._id))
    .order("desc")
    .collect();
}

/** A competition's season being played on this deployment (`seasonBeingPlayed`); undefined before one is loaded. */
export const playedSeason = async (ctx: QueryCtx, name: string): Promise<Doc<"seasons"> | undefined> => seasonBeingPlayed(name, await storedSeasons(ctx, name), isSim());

/** The report on one of the competition's seasons: `year`'s, else the season being played. A year it hasn't stored is an error. */
export const seasonReport = query({
  args: { competition: v.string(), year: v.optional(v.number()) },
  handler: async (ctx, { competition: name, year }): Promise<SeasonReport> => {
    await requireAdmin(ctx);
    const stored = await storedSeasons(ctx, name);
    const seasons = stored.map((s) => ({ year: s.year, sim: isSimSeason(name, s.year) }));
    const season = year === undefined ? seasonBeingPlayed(name, stored, isSim()) : stored.find((s) => s.year === year);
    if (year !== undefined && season === undefined) throw new Error(`No ${name} ${year} season is stored.`);
    const { season: openAlerts, site: siteAlerts } = await openAlertCounts(ctx, season?._id);
    if (season === undefined) return { season: null, year: null, seasons, openAlerts, siteAlerts, mismatches: 0, prices: priceSpread([], []) };
    const gameweeks = await gameweeksOf(ctx, season._id);
    const prices = await priceRowsOf(ctx, season._id);
    return {
      season: `${name} ${season.year}`,
      year: season.year,
      seasons,
      openAlerts,
      siteAlerts,
      mismatches: await mismatchCount(ctx, season._id),
      prices: priceSpread(prices, gameweeks.map((gw) => gw.number)),
    };
  },
});
