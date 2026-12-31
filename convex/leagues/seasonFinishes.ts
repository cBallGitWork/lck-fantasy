// A season's finishes (spec/08, Overall tiers; #758): each manager's final rank and tier on the whole Overall
// season table, kept as the season's last gameweek turns final (convex/gameweeks/finishWeek.ts), and read as
// a profile's Past seasons. The managers are read and stored a page at a time, as their points are.
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type ActionCtx, type QueryCtx } from "../_generated/server";
import { gameweeksOf, stagesToLoad } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE, everyPage } from "../gameweeks/pointsStore";
import { seasonFinish } from "../schema";
import { requireSeasonById } from "../world/season";
import { memberOf } from "./standings";
import { leagueTable, type LeagueMember } from "./tables";
import type { TabGameweek } from "./tabs";
import { finalTiers, type RankedTier, type TierCutoff } from "./tiers";
import { splitCountOf } from "../../shared/region";

/** A manager on the season's Overall table: their entry and its stored gameweeks. */
interface Finisher {
  entry: Id<"entries">;
  manager: Id<"managers">;
  firstGameweek: number;
  member: LeagueMember;
}

/** One page of Overall's members who scored in the season, with the gameweeks it ran over and its tier cut-offs. */
export interface FinishersPage {
  finishers: Finisher[];
  range: { first: number; last: number };
  /** The gameweeks it ran over, as a table counts them. */
  gameweeks: TabGameweek[];
  cutoffs: TierCutoff[];
  continueCursor: string;
  isDone: boolean;
}

/** One page of the season's Overall table, split `split`'s, or the season's as it stood after gameweek `through`: each member whose first gameweek is in it, as the table ranks them. */
export const finishersPage = internalQuery({
  args: { season: v.id("seasons"), split: v.optional(v.number()), through: v.optional(v.number()), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season: seasonId, split, through = Infinity, paginationOpts }): Promise<FinishersPage> => {
    const { season } = await requireSeasonById(ctx, seasonId, "A final rank");
    const weeks = (await gameweeksOf(ctx, seasonId)).filter((gameweek) => gameweek.number <= through && (split === undefined || gameweek.split === split));
    if (weeks.length === 0) throw new Error(`Season ${seasonId} has no split ${split}.`);
    const range = { first: weeks[0]!.number, last: weeks.at(-1)!.number };
    const base = { range, gameweeks: weeks.map(({ number, split, pointsIn }) => ({ number, split, pointsIn })), cutoffs: season.settings.tierCutoffs };
    const overall = await ctx.db.query("leagues").withIndex("by_kind", (q) => q.eq("season", seasonId).eq("kind", "overall")).first();
    if (overall === null) return { ...base, finishers: [], continueCursor: "", isDone: true };
    const page = await ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", overall._id)).paginate(paginationOpts);
    const entries = (await Promise.all(page.page.map((row) => ctx.db.get(row.entry)))).flatMap((entry) => (entry !== null && entry.firstGameweek <= range.last ? [entry] : []));
    const finishers = await Promise.all(entries.map(async (entry) => ({ entry: entry._id, manager: entry.manager, firstGameweek: entry.firstGameweek, member: await memberOf(ctx, entry, range.first, range.last) })));
    return { ...base, finishers, continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

/** A page of finishes kept, one row an entry: a second keeping of a season overwrites the first. */
export const storeFinishes = internalMutation({
  args: { season: v.id("seasons"), finishes: v.array(v.object(seasonFinish)) },
  handler: async (ctx, { season, finishes }): Promise<null> => {
    for (const row of finishes) {
      const kept = await ctx.db.query("seasonFinishes").withIndex("by_entry", (q) => q.eq("entry", row.entry)).unique();
      if (kept === null) await ctx.db.insert("seasonFinishes", { season, ...row });
      else await ctx.db.replace(kept._id, { season, ...row });
    }
    return null;
  },
});

/** Every manager's final rank and tier kept, from the season's whole Overall table as its last gameweek's points stand. */
export async function keepFinishes(ctx: ActionCtx, season: Id<"seasons">): Promise<void> {
  const pages = await everyPage((paginationOpts): Promise<FinishersPage> => ctx.runQuery(internal.leagues.seasonFinishes.finishersPage, { season, paginationOpts }));
  const { range, cutoffs } = pages[0]!;
  const finishers = new Map(pages.flatMap((page) => page.finishers).map((one) => [one.member.entryId, one]));
  const table = leagueTable([...finishers.values()].map((one) => one.member), range, range.first, range.last);
  const finishes = finalTiers(table, cutoffs).map(({ entryId, rank, tier }) => {
    const { entry, manager } = finishers.get(entryId)!;
    return { entry, manager, rank, tier };
  });
  for (let from = 0; from < finishes.length; from += ENTRIES_PER_PAGE) {
    await ctx.runMutation(internal.leagues.seasonFinishes.storeFinishes, { season, finishes: finishes.slice(from, from + ENTRIES_PER_PAGE) });
  }
}

/** Whether a season ends with `split`: its last, those whose dates aren't out counted. */
export const isLastSplit = (competition: Doc<"competitions">, { year, splits }: Doc<"seasons">, split: number): boolean => split >= (splitCountOf(competition.name, year) ?? splits.length);

/** Whether a season has ended: its last stored gameweek is final, in its last split, with no stage of it still to load. */
export function seasonEnded(competition: Doc<"competitions">, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[]): boolean {
  const last = gameweeks.at(-1);
  return last?.state === "final" && stagesToLoad(season, gameweeks, last).length === 0 && isLastSplit(competition, season, last.split);
}

/** A season that has ended, as a profile's Past seasons lists it (spec/08): `LCK 2027`, Diamond II, 2,104th. */
export interface PastSeason {
  season: string;
  tier: RankedTier;
  rank: number;
}

/** A manager's ended seasons in one region, latest first, one row a season: the shown region's History holds only its
 *  own (spec/16). A season has ended once the last gameweek of its last split is final: one whose next split isn't
 *  stored yet, or was stored after its finishes were kept, isn't listed. */
export async function pastSeasonsOf(ctx: QueryCtx, manager: Id<"managers">, region: Id<"competitions">): Promise<PastSeason[]> {
  const kept = await ctx.db.query("seasonFinishes").withIndex("by_manager", (q) => q.eq("manager", manager)).collect();
  const rows = await Promise.all(
    kept.map(async ({ season: seasonId, tier, rank }) => {
      const { season, competition } = await requireSeasonById(ctx, seasonId, "A final rank");
      if (competition._id !== region) return null;
      const last = (await gameweeksOf(ctx, seasonId)).at(-1);
      return last?.state === "final" && isLastSplit(competition, season, last.split) ? { year: season.year, row: { season: `${competition.name} ${season.year}`, tier, rank } } : null;
    }),
  );
  return rows.filter((one) => one !== null).sort((a, b) => b.year - a.year).map((one) => one.row);
}
