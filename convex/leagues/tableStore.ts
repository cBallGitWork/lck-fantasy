// League tables kept (#762; spec/08, Tables): every league's table on each tab worked out once, by the job that finishes
// gameweeks each time a week's points are stored, and again for one league when a manager joins, leaves or is removed
// from a private one or deletes a team, so a page of a table reads its own rows, never every member's gameweeks. Members are read a page at a time and
// rows written a batch at a time; a table swaps to its new rows only once all are written, so no reader sees half of one.
import { paginationOptsValidator, type PaginationOptions } from "convex/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalAction, internalMutation, internalQuery, type ActionCtx, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import { everyPage } from "../gameweeks/pointsStore";
import { requireSeasonById } from "../world/season";
import { addTo } from "../../shared/addTo";
import { legendOf } from "./overallGroups";
import { builtTable, membershipsOf } from "./rows";
import { memberOf } from "./standings";
import { rangeOf, tabsOf, tabTable, type Tab, type TabGameweek, type TabMember } from "./tabs";

/** Rows written or dropped in one run: each is a small row, so a run stays far inside Convex's write limit. */
export const ROWS_PER_WRITE = 1000;

/** What every table of a season is worked out from besides its members: its gameweeks, Overall's tabs and every
 *  other league's, and Legend, by entry. */
interface TablesNeeds {
  gameweeks: TabGameweek[];
  overallTabs: Tab[];
  otherTabs: Tab[];
  legend: string[];
}

export const tablesNeeds = internalQuery({
  args: { season: v.id("seasons") },
  handler: async (ctx, { season: seasonId }): Promise<TablesNeeds> => {
    const { season } = await requireSeasonById(ctx, seasonId, "A league table");
    const gameweeks = (await gameweeksOf(ctx, seasonId)).map(({ number, split, pointsIn }) => ({ number, split, ...(pointsIn !== undefined && { pointsIn }) }));
    return { gameweeks, overallTabs: tabsOf("overall", season), otherTabs: tabsOf("country", season), legend: [...(await legendOf(ctx, seasonId))] };
  },
});

/** A league as its tables are kept: the gameweek a private one counts from, and the tabs it has a table for already. */
interface TableLeague {
  league: Id<"leagues">;
  kind: Doc<"leagues">["kind"];
  start: number;
  built: string[];
}

async function tableLeague(ctx: QueryCtx, league: Doc<"leagues">): Promise<TableLeague> {
  const built = await ctx.db.query("leagueTableBuilds").withIndex("by_tab", (q) => q.eq("league", league._id)).collect();
  return { league: league._id, kind: league.kind, start: league.kind === "private" ? league.startGameweek : 0, built: built.map((one) => one.tab) };
}

/** One page of the season's leagues. */
export const leaguesPage = internalQuery({
  args: { season: v.id("seasons"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, paginationOpts }) => {
    const page = await ctx.db.query("leagues").withIndex("by_kind", (q) => q.eq("season", season)).paginate(paginationOpts);
    return { leagues: await Promise.all(page.page.map((league) => tableLeague(ctx, league))), continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

/** One league, or null where it is gone. */
export const oneLeague = internalQuery({
  args: { league: v.id("leagues") },
  handler: async (ctx, { league }): Promise<(TableLeague & { season: Id<"seasons"> }) | null> => {
    const row = await ctx.db.get(league);
    return row === null ? null : { ...(await tableLeague(ctx, row)), season: row.season };
  },
});

/** A member with the season's gameweeks stored for them and the leagues they're in. */
type TableMember = TabMember & { leagues: string[] };

/** One page of the members a table counts: league `league`'s, or with none named every entry of the season, each
 *  with their stored gameweeks over the whole season and the leagues they're in. */
export const membersPage = internalQuery({
  args: { season: v.id("seasons"), league: v.optional(v.id("leagues")), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, league, paginationOpts }) => {
    const { first, last } = rangeOf(await gameweeksOf(ctx, season));
    const page = league === undefined ? await entriesPage(ctx, season, paginationOpts) : await leagueMembersPage(ctx, league, paginationOpts);
    const members = await Promise.all(
      page.entries.map(async (entry): Promise<TableMember> => ({
        ...(await memberOf(ctx, entry, first, last)),
        leagues: league === undefined ? (await membershipsOf(ctx, entry._id)).map((row) => row.league) : [league],
      })),
    );
    return { members, continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

async function entriesPage(ctx: QueryCtx, season: Id<"seasons">, paginationOpts: PaginationOptions) {
  const page = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).paginate(paginationOpts);
  return { entries: page.page, continueCursor: page.continueCursor, isDone: page.isDone };
}

async function leagueMembersPage(ctx: QueryCtx, league: Id<"leagues">, paginationOpts: PaginationOptions) {
  const page = await ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league)).paginate(paginationOpts);
  const entries = (await Promise.all(page.page.map((row) => ctx.db.get(row.entry)))).filter((entry) => entry !== null);
  return { entries, continueCursor: page.continueCursor, isDone: page.isDone };
}

const tableArgs = { league: v.id("leagues"), tab: v.string(), build: v.string() };
const tableRow = v.object({ entry: v.id("entries"), rank: v.number(), move: v.union(v.number(), v.null()), week: v.number(), total: v.number(), split: v.optional(v.number()) });

/** When a build's points were read, padded so builds sort as their times do. */
const buildTime = (builtAt: number) => String(builtAt).padStart(16, "0");

/** A batch of a build's rows written; none is read until its table swaps to it. Nothing where the league is gone, so
 *  no row outlives it, and no row for a team deleted since its members were read; one deleted after its row is written
 *  takes that row with it (convex/settings/deleting.ts; #1148). */
export const storeRows = internalMutation({
  args: { ...tableArgs, season: v.id("seasons"), rows: v.array(tableRow) },
  handler: async (ctx, { rows, ...build }): Promise<null> => {
    if ((await ctx.db.get(build.league)) === null) return null;
    for (const row of rows) if ((await ctx.db.get(row.entry)) !== null) await ctx.db.insert("leagueRows", { ...build, ...row });
    return null;
  },
});

/** A table swapped to a build whose rows are all written. Says which build's rows are to go: the one it replaced, or
 *  none; or its own, where the league is gone or a newer build is in already. */
export const swapTable = internalMutation({
  args: { ...tableArgs, season: v.id("seasons"), builtAt: v.number(), upTo: v.union(v.number(), v.null()), size: v.number(), members: v.number(), before: v.number() },
  handler: async (ctx, table): Promise<string | null> => {
    if ((await ctx.db.get(table.league)) === null) return table.build;
    const kept = await builtTable(ctx, table.league, table.tab);
    if (kept === null) await ctx.db.insert("leagueTableBuilds", table);
    else if (kept.builtAt > table.builtAt) return table.build;
    else await ctx.db.replace(kept._id, table);
    return kept?.build ?? null;
  },
});

/** A batch of a build's rows deleted; true while more are left. */
export const dropRows = internalMutation({
  args: tableArgs,
  handler: async (ctx, { league, tab, build }): Promise<boolean> => {
    const rows = await ctx.db
      .query("leagueRows")
      .withIndex("by_rank", (q) => q.eq("league", league).eq("tab", tab).eq("build", build))
      .take(ROWS_PER_WRITE);
    for (const row of rows) await ctx.db.delete(row._id);
    return rows.length === ROWS_PER_WRITE;
  },
});

/** A batch of a table's stray rows deleted: those of builds read before `before` that no table swapped to, left by a
 *  keeping that died part-way. A keeping of them still running is older than the table now, so it never swaps in.
 *  True while more are left. */
export const dropStrays = internalMutation({
  args: { league: v.id("leagues"), tab: v.string(), before: v.number() },
  handler: async (ctx, { league, tab, before }): Promise<boolean> => {
    const rows = await ctx.db
      .query("leagueRows")
      .withIndex("by_rank", (q) => q.eq("league", league).eq("tab", tab).lt("build", buildTime(before)))
      .take(ROWS_PER_WRITE);
    for (const row of rows) await ctx.db.delete(row._id);
    return rows.length === ROWS_PER_WRITE;
  },
});

/** A batch of a deleted league's rows deleted, the next batch booked while more are left (convex/leagues/rows.ts). */
export const dropLeagueRows = internalMutation({
  args: { league: v.id("leagues") },
  handler: async (ctx, { league }): Promise<null> => {
    const rows = await ctx.db.query("leagueRows").withIndex("by_rank", (q) => q.eq("league", league)).take(ROWS_PER_WRITE);
    for (const row of rows) await ctx.db.delete(row._id);
    if (rows.length === ROWS_PER_WRITE) await ctx.scheduler.runAfter(0, internal.leagues.tableStore.dropLeagueRows, { league });
    return null;
  },
});

/** A table's rows written as a new build, the table swapped to it, and the build it replaced and any strays dropped. */
async function keepTable(ctx: ActionCtx, season: Id<"seasons">, league: Id<"leagues">, tab: string, builtAt: number, members: number, { upTo, rows, before }: ReturnType<typeof tabTable>) {
  const build = `${buildTime(builtAt)}-${Math.random().toString(36).slice(2, 10)}`;
  const stored = rows.map(({ entryId, ...row }) => ({ ...row, entry: entryId as Id<"entries"> }));
  for (let from = 0; from < stored.length; from += ROWS_PER_WRITE) {
    await ctx.runMutation(internal.leagues.tableStore.storeRows, { season, league, tab, build, rows: stored.slice(from, from + ROWS_PER_WRITE) });
  }
  const gone = await ctx.runMutation(internal.leagues.tableStore.swapTable, { season, league, tab, build, builtAt, upTo, size: rows.length, members, before });
  if (gone !== null) while (await ctx.runMutation(internal.leagues.tableStore.dropRows, { league, tab, build: gone }));
  while (await ctx.runMutation(internal.leagues.tableStore.dropStrays, { league, tab, before: builtAt }));
}

/** What one keeping of tables reads first: when it started, before any points were read, so a keeping that read older
 *  points never replaces one that read newer; and what the tables need besides their members. */
async function startKeeping(ctx: ActionCtx, season: Id<"seasons">) {
  const builtAt = Date.now();
  return { builtAt, needs: (await ctx.runQuery(internal.leagues.tableStore.tablesNeeds, { season })) as TablesNeeds };
}

/** Each of `leagues`' tables that `keeps` names, worked out from `members` and kept. */
async function keepLeagues(ctx: ActionCtx, season: Id<"seasons">, { builtAt, needs }: Awaited<ReturnType<typeof startKeeping>>, leagues: readonly TableLeague[], members: readonly TableMember[], keeps: (league: TableLeague, tab: Tab) => boolean) {
  const legend = new Set(needs.legend);
  const byLeague = new Map<string, TableMember[]>();
  for (const member of members) for (const league of member.leagues) addTo(byLeague, league, member);
  for (const league of leagues) {
    const own = byLeague.get(league.league) ?? [];
    for (const tab of league.kind === "overall" ? needs.overallTabs : needs.otherTabs) {
      if (keeps(league, tab)) await keepTable(ctx, season, league.league, tab.key, builtAt, own.length, tabTable(own, needs.gameweeks, tab, league.start, legend));
    }
  }
}

/** Every league's tables that count `gameweek`, just stored: the season's and its split's, Legend's and Rise's in the
 *  grouped split, and theirs too for an earlier split's week once the grouped split has points in, as they count season
 *  points and the groups may have been kept again with it (#1315). A table never kept yet, as a league made since, is kept too. */
export async function keepTables(ctx: ActionCtx, season: Id<"seasons">, gameweek: number): Promise<void> {
  const started = await startKeeping(ctx, season);
  const leagues = (await everyPage((paginationOpts) => ctx.runQuery(internal.leagues.tableStore.leaguesPage, { season, paginationOpts }))).flatMap((page) => page.leagues);
  const members = (await everyPage((paginationOpts) => ctx.runQuery(internal.leagues.tableStore.membersPage, { season, paginationOpts }))).flatMap((page) => page.members);
  const { gameweeks } = started.needs;
  const split = gameweeks.find((one) => one.number === gameweek)?.split;
  const countsEarlier = (tab: Tab) =>
    tab.group !== undefined && split !== undefined && split < tab.split! && gameweeks.some((one) => one.split === tab.split && one.pointsIn === true);
  await keepLeagues(ctx, season, started, leagues, members, (league, tab) => tab.split === undefined || tab.split === split || countsEarlier(tab) || !league.built.includes(tab.key));
}

/** One league's every table kept again: booked when a manager joins, leaves or is removed from a private league, or
 *  deletes a team in any league but Overall, so its table shows the change at once, as it did when it was read whole.
 *  Nothing where the league is gone. */
export const keepLeagueTables = internalAction({
  args: { league: v.id("leagues") },
  handler: async (ctx, { league }): Promise<null> => {
    const one = await ctx.runQuery(internal.leagues.tableStore.oneLeague, { league });
    if (one === null) return null;
    const started = await startKeeping(ctx, one.season);
    const members = (await everyPage((paginationOpts) => ctx.runQuery(internal.leagues.tableStore.membersPage, { season: one.season, league, paginationOpts }))).flatMap((page) => page.members);
    await keepLeagues(ctx, one.season, started, [one], members, () => true);
    return null;
  },
});
