// A league's stored rows, read and joined: its members, a manager's membership and the leagues they're in.
import type { PaginationOptions } from "convex/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { SEASON_TAB } from "./tabs";

/** A membership's league; a membership whose league is gone is a broken row, said so. */
export async function leagueOf(ctx: QueryCtx, row: Doc<"leagueEntries">): Promise<Doc<"leagues">> {
  const league = await ctx.db.get(row.league);
  if (league === null) throw new Error(`No league ${row.league} for membership ${row._id}.`);
  return league;
}

export const membersOf = (ctx: QueryCtx, league: Id<"leagues">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league)).collect();

/** One page of a league's members, for a league too big to read whole in one call. */
export const membersPageOf = (ctx: QueryCtx, league: Id<"leagues">, page: PaginationOptions) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league)).paginate(page);

export const membershipsOf = (ctx: QueryCtx, entry: Id<"entries">) =>
  ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();

export const membership = (ctx: QueryCtx, league: Id<"leagues">, entry: Id<"entries">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league).eq("entry", entry)).first();

export async function join(ctx: MutationCtx, league: Id<"leagues">, entry: Id<"entries">) {
  if ((await membership(ctx, league, entry)) === null) await ctx.db.insert("leagueEntries", { league, entry });
}

/** A league's table on a tab as convex/leagues/tableStore.ts last kept it, or null before it has. */
export const builtTable = (ctx: QueryCtx, league: Id<"leagues">, tab: string) =>
  ctx.db
    .query("leagueTableBuilds")
    .withIndex("by_tab", (q) => q.eq("league", league).eq("tab", tab))
    .unique();

/** Whether a kept table has anything to show: a counted gameweek, and a manager in it. */
export const hasTable = (built: Doc<"leagueTableBuilds"> | null): built is Doc<"leagueTableBuilds"> & { upTo: number } => built !== null && built.upTo !== null && built.size > 0;

/** An entry's row on a kept table, or null where it has none. */
export const keptRow = (ctx: QueryCtx, built: Doc<"leagueTableBuilds">, entry: Id<"entries">) =>
  ctx.db
    .query("leagueRows")
    .withIndex("by_build_entry", (q) => q.eq("league", built.league).eq("tab", built.tab).eq("build", built.build).eq("entry", entry))
    .unique();

/** Every table kept for a league gone with it, as its maker deletes it, and their rows booked to go a batch at a time,
 *  as a league of thousands has too many for one run. */
export async function dropTables(ctx: MutationCtx, league: Id<"leagues">): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.leagues.tableStore.dropLeagueRows, { league });
  for (const row of await ctx.db.query("leagueTableBuilds").withIndex("by_tab", (q) => q.eq("league", league)).collect()) await ctx.db.delete(row._id);
}

/** A league's tables kept again (convex/leagues/tableStore.ts) once a manager has joined, left or been removed from a
 *  private one, or deleted their team, so its table shows the change at once. */
export const keepTablesSoon = (ctx: MutationCtx, league: Id<"leagues">) => ctx.scheduler.runAfter(0, internal.leagues.tableStore.keepLeagueTables, { league });

const KIND_ORDER: Doc<"leagues">["kind"][] = ["overall", "country", "team", "private"];

/** A page's order of leagues: Overall, country and team first, then the private ones. */
export const byKind = (a: Pick<Doc<"leagues">, "kind">, b: Pick<Doc<"leagues">, "kind">) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind);

/** How many managers a league holds, as its season table last kept it (convex/leagues/tableStore.ts), so a league of 10,000
 *  isn't read whole. A private league kept no table of yet counts its members; any other shows no count before it has
 *  ranks, so reads 0. */
export async function leagueSize(ctx: QueryCtx, league: Doc<"leagues">): Promise<number> {
  const kept = await builtTable(ctx, league._id, SEASON_TAB);
  return kept?.members ?? (league.kind === "private" ? (await membersOf(ctx, league._id)).length : 0);
}

/** An entry's leagues, Overall, country and team first, then its private ones, each with its size.
 *  Whose entry it is is the caller's to check. */
export async function leaguesWithSizes(ctx: QueryCtx, entry: Id<"entries">) {
  const rows = await membershipsOf(ctx, entry);
  const leagues = await Promise.all(
    rows.map(async (row) => {
      const league = await leagueOf(ctx, row);
      return { ...league, size: await leagueSize(ctx, league) };
    }),
  );
  return leagues.sort(byKind);
}
