// A league's stored rows, read and joined: its members, a manager's membership and the leagues they're in.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** A membership's league; a membership whose league is gone is a broken row, said so. */
export async function leagueOf(ctx: QueryCtx, row: Doc<"leagueEntries">): Promise<Doc<"leagues">> {
  const league = await ctx.db.get(row.league);
  if (league === null) throw new Error(`No league ${row.league} for membership ${row._id}.`);
  return league;
}

export const membersOf = (ctx: QueryCtx, league: Id<"leagues">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league)).collect();

export const membershipsOf = (ctx: QueryCtx, entry: Id<"entries">) =>
  ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();

export const membership = (ctx: QueryCtx, league: Id<"leagues">, entry: Id<"entries">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league).eq("entry", entry)).first();

export async function join(ctx: MutationCtx, league: Id<"leagues">, entry: Id<"entries">) {
  if ((await membership(ctx, league, entry)) === null) await ctx.db.insert("leagueEntries", { league, entry });
}

const KIND_ORDER: Doc<"leagues">["kind"][] = ["overall", "country", "team", "private"];

/** A page's order of leagues: Overall, country and team first, then the private ones. */
export const byKind = (a: Pick<Doc<"leagues">, "kind">, b: Pick<Doc<"leagues">, "kind">) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind);

/** An entry's leagues, Overall, country and team first, then its private ones, each with its member
 *  count; whose entry it is is the caller's to check. */
export async function leaguesWithSizes(ctx: QueryCtx, entry: Id<"entries">) {
  const rows = await membershipsOf(ctx, entry);
  const leagues = await Promise.all(rows.map(async (row) => ({ ...(await leagueOf(ctx, row)), size: (await membersOf(ctx, row.league)).length })));
  return leagues.sort(byKind);
}
