// Legend and Rise (spec/08): Overall's two groups in Split 2. The top half of Split 1's Overall table is kept as
// Legend and the rest as Rise as Split 1's last gameweek turns final (convex/gameweeks/finishWeek.ts), and again as an
// earlier one settles late, so a manager's group is fixed for Split 2 from its first deadline. One who joins in Split 2 has none kept, so is Rise.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type ActionCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE, everyPage } from "../gameweeks/pointsStore";
import { requireSeasonById } from "../world/season";
import { overallGroup } from "./groupsTable";
import type { FinishersPage } from "./seasonFinishes";
import { splitCountOf } from "../../shared/region";
import { groupingSplit, inLegend, leagueTable, type OverallGroup } from "./tables";

/** The split whose table makes the groups as `gameweek` turns final, the season's Overall splits and another split follows,
 *  named yet or not; else null. They are made as its last gameweek does, and made again as an earlier one settles late,
 *  until the next split's first deadline fixes them (#1315). */
export const groupsDue = internalQuery({
  args: { season: v.id("seasons"), gameweek: v.number() },
  handler: async (ctx, { season: seasonId, gameweek }): Promise<number | null> => {
    const { season, competition } = await requireSeasonById(ctx, seasonId, "Overall's groups");
    const from = groupingSplit(season, splitCountOf(competition.name, season.year));
    if (from === null) return null;
    const weeks = await gameweeksOf(ctx, seasonId);
    const own = weeks.filter((week) => week.split === from);
    const last = own.at(-1);
    if (last?.number === gameweek) return from;
    if (last?.state !== "final" || !own.some((week) => week.number === gameweek)) return null;
    const next = weeks.find((week) => week.split > from);
    return next === undefined || !deadlinePassed(next.deadline, await now(ctx)) ? from : null;
  },
});

/** A page of groups kept, one row an entry: a second keeping overwrites the first. */
export const storeGroups = internalMutation({
  args: { season: v.id("seasons"), groups: v.array(v.object({ entry: v.id("entries"), group: overallGroup })) },
  handler: async (ctx, { season, groups }): Promise<null> => {
    for (const row of groups) {
      const kept = await ctx.db.query("overallGroups").withIndex("by_entry", (q) => q.eq("entry", row.entry)).unique();
      if (kept === null) await ctx.db.insert("overallGroups", { season, ...row });
      else await ctx.db.replace(kept._id, { season, ...row });
    }
    return null;
  },
});

/** Overall's groups kept, where `gameweek`'s final storing settles Split 1 (`groupsDue`): Split 1's whole Overall table as its points stand. */
export async function keepGroups(ctx: ActionCtx, { season, gameweek }: { season: Id<"seasons">; gameweek: number }): Promise<void> {
  const split = await ctx.runQuery(internal.leagues.overallGroups.groupsDue, { season, gameweek });
  if (split === null) return;
  const pages = await everyPage((paginationOpts): Promise<FinishersPage> => ctx.runQuery(internal.leagues.seasonFinishes.finishersPage, { season, split, paginationOpts }));
  const { range } = pages[0]!;
  const table = leagueTable(pages.flatMap((page) => page.finishers.map((one) => one.member)), range, range.first, range.last);
  const groups = table.map((row) => ({ entry: row.entryId as Id<"entries">, group: inLegend(row.rank, table.length) ? ("legend" as const) : ("rise" as const) }));
  for (let from = 0; from < groups.length; from += ENTRIES_PER_PAGE) {
    await ctx.runMutation(internal.leagues.overallGroups.storeGroups, { season, groups: groups.slice(from, from + ENTRIES_PER_PAGE) });
  }
}

/** The season's Legend, by entry id: everyone else in Overall is Rise. */
export async function legendOf(ctx: QueryCtx, season: Id<"seasons">): Promise<Set<string>> {
  const rows = await ctx.db.query("overallGroups").withIndex("by_group", (q) => q.eq("season", season).eq("group", "legend")).collect();
  return new Set(rows.map((row) => row.entry));
}

/** An entry's own group, read alone: Legend where kept so, else Rise. */
export async function groupOfEntry(ctx: QueryCtx, entry: Id<"entries">): Promise<OverallGroup> {
  const kept = await ctx.db.query("overallGroups").withIndex("by_entry", (q) => q.eq("entry", entry)).unique();
  return kept?.group === "legend" ? "legend" : "rise";
}

/** An entry's group: Legend where kept so, else Rise. */
export const groupOf = (legend: ReadonlySet<string>, entry: string): OverallGroup => (legend.has(entry) ? "legend" : "rise");
