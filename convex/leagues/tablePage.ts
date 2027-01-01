// A page of a league's table as convex/leagues/tableStore.ts keeps it (spec/08, The Leagues page; #762): 50 rows a page
// as the season's data says, ranks 1 to 50 on page 1, and the reader's own row on every read, so a table of 10,000 costs a
// page's reads. Anyone with the league's address may read it (spec/08, Private leagues); only a member gets its code.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweekIn, gameweeksOf } from "../gameweeks/gameweek";
import { entryOf, signedInAccount } from "../signIn/store";
import { findSeason, seasonArgs } from "../world/season";
import { groupOfEntry } from "./overallGroups";
import { builtTable, hasTable, keptRow, membership } from "./rows";
import { lastFinalOf, leagueOf, shownRow, weekShown, type RowsShown, type Standings, type StandingsRow } from "./standings";
import { rangeOf, tabKey, tableGroup, type TableGroup } from "./tabs";
import { chaseTag, groupedSplits, pageRanks } from "./tables";
import { gapRanks, gapsAt, type TierCutoff, type TierGaps } from "./tiers";

/** A page of a table. `rows` holds the page's rows and the reader's own, and the asked entry's, wherever they are. */
export interface TablePage extends Standings {
  /** The managers ranked on the table: what Overall's tiers are cut from, and the pages counted from. */
  size: number;
  /** The page asked for, its rows in rank order as one run; none where no page is asked. A list of runs, as a tab open
   *  since page 1 had a gap in it still reads it so. */
  runs: StandingsRow[][];
  /** While a private league has no table: its first gameweek's deadline, till it passes. */
  startsAt?: number;
  /** On Overall's season table, the reader's two gaps to the tier lines once they hold a tier (spec/08, Points). */
  tierGaps?: TierGaps;
}

/**
 * A league's table on a tab as last kept: the season, or split `split` (Road to MSI inside Split 1's), and on Overall's
 * grouped split `group`'s, the reader's own group's when not given (Legend for a reader with no entry), `all` the split's
 * whole table (spec/08, Legend and Rise). Page `page` of it, every rank on it (spec/08, The Leagues page); no rows with no
 * page asked, as for a rank alone. `full` does nothing: a tab open since page 1 had a gap in it still sends it.
 * `rows` carries the reader's row, and `entry`'s where one is asked, for a rank on another manager's page. From a
 * deadline until that gameweek is first scored the week shown is the new one at 0, on the table as it stood. On
 * Overall's season table it carries the reader's tier gaps, read from the rows at the tier lines. Null when the address
 * names none of the season's leagues.
 */
export const leagueTablePage = query({
  args: { ...seasonArgs, league: v.string(), split: v.optional(v.number()), group: v.optional(tableGroup), page: v.optional(v.number()), full: v.optional(v.boolean()), entry: v.optional(v.id("entries")) },
  handler: async (ctx, { league: address, split, group: asked, page, entry: other, ...args }): Promise<TablePage | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    // The id comes from the page's address, so one naming no league reads as none, never a thrown error.
    const leagueId = ctx.db.normalizeId("leagues", address);
    const league = leagueId === null ? null : await ctx.db.get(leagueId);
    if (found === null || league === null || league.season !== found.season._id) return null;
    const season = found.season._id;
    const account = await signedInAccount(ctx);
    const reader = account === null ? null : ((await entryOf(ctx, account, season))?._id ?? null);
    const isMember = reader !== null && (await membership(ctx, league._id, reader)) !== null;
    const grouped = league.kind === "overall" && split !== undefined && groupedSplits(found.season)?.grouped === split;
    const group: TableGroup | undefined = grouped ? (asked ?? (reader === null ? "legend" : await groupOfEntry(ctx, reader))) : undefined;
    const noTable: TablePage = { league: await leagueOf(ctx, found.competition.name, league, reader, isMember, group), week: null, rows: [], size: 0, runs: [] };

    const built = await builtTable(ctx, league._id, tabKey(split, group));
    const gameweeks = await gameweeksOf(ctx, season);
    const at = await now(ctx);
    if (!hasTable(built)) {
      const startsAt = league.kind === "private" ? gameweekIn(gameweeks, season, league.startGameweek).deadline : null;
      return startsAt === null || deadlinePassed(startsAt, at) ? noTable : { ...noTable, startsAt };
    }
    const week = weekShown(gameweeks, built.upTo, rangeOf(gameweeks, split).last, at);
    const shown: RowsShown = { week, upTo: built.upTo, lastFinal: lastFinalOf(gameweeks), reader, chases: league.kind !== "overall" };
    const read = readRows(ctx, built, shown);
    const mine = reader === null ? null : await read.ofEntry(reader);
    const runs = page === undefined ? [] : [await read.ranks(pageRanks(page, pageSizeOf(found.season.settings)))];
    const asking = other === undefined || other === reader ? null : await read.ofEntry(other);
    const onPage = new Set(runs.flat().map((row) => row.entry));
    const rows = [...runs.flat(), ...[mine, asking].filter((row): row is StandingsRow => row !== null && !onPage.has(row.entry))];
    const gaps = league.kind === "overall" && split === undefined && mine?.hasTier ? await read.gaps(mine, found.season.settings.tierCutoffs) : undefined;
    return { ...noTable, week, rows, size: built.size, runs, ...(gaps && { tierGaps: gaps }) };
  },
});

/** The rows a page of a league's table holds, from the season's data. */
function pageSizeOf({ leagueTablePage: page }: Doc<"seasons">["settings"]): number {
  if (page === undefined) throw new Error("The season was stored before its league table's page size was data: load its season file again.");
  return page.pageSize;
}

/** A table's kept rows read as the page draws them: those ranked `first` to `last`, or one entry's. */
function readRows(ctx: QueryCtx, built: Doc<"leagueTableBuilds">, shown: RowsShown) {
  const kept = () => ctx.db.query("leagueRows");
  const at = (first: number, last: number) =>
    kept()
      .withIndex("by_rank", (q) => q.eq("league", built.league).eq("tab", built.tab).eq("build", built.build).gte("rank", first).lte("rank", last))
      .collect();
  const drawn = async (row: Doc<"leagueRows">): Promise<StandingsRow> => {
    const entry = await ctx.db.get(row.entry);
    if (entry === null) throw new Error(`League ${built.league}'s table holds entry ${row.entry}, which isn't stored.`);
    // The chase tag measures to the row above, or the row below when 1st.
    const chase = async () => chaseTag((await at(row.rank - 1, row.rank + 1)).map(({ entry: id, rank, total }) => ({ entryId: id, rank, total })), row.entry);
    return shownRow(ctx, { ...row, entryId: row.entry }, entry, shown, chase);
  };
  return {
    ranks: async ({ first, last }: { first: number; last: number }) => Promise.all((await at(first, last)).map(drawn)),
    ofEntry: async (entry: Id<"entries">) => {
      const row = await keptRow(ctx, built, entry);
      return row === null ? null : drawn(row);
    },
    gaps: async (own: StandingsRow, cutoffs: readonly TierCutoff[]) => {
      const { above, below } = gapRanks(own.rank, built.size, cutoffs);
      const rowAt = async (rank: number | null) => (rank === null ? undefined : (await at(rank, rank))[0]);
      return gapsAt(own, await rowAt(above), await rowAt(below), built.size, cutoffs);
    },
  };
}
