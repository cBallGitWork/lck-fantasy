// A league's tabs (spec/08, Tables; Legend and Rise) and each tab's table worked out from its members' stored
// gameweeks: what convex/leagues/tableStore.ts keeps and convex/leagues/tablePage.ts reads a page of.
import { v } from "convex/values";
import { groupedSplits, leagueTable, legendRiseTable, rankMovement, type LeagueMember, type OverallGroup, type TableRow } from "./tables";
import { overallGroup } from "./groupsTable";

/** A table of Overall on its grouped split's tab: Legend's, Rise's, or the whole league's, `all`. */
export type TableGroup = OverallGroup | "all";
export const tableGroup = v.union(overallGroup, v.literal("all"));

/** The season's tab, as a stored table names it. */
export const SEASON_TAB = "season";

/** The stored table a tab reads: the season's, a split's, or on the grouped split Legend's or Rise's; everyone's there is the split's. */
export function tabKey(split: number | undefined, group: TableGroup | undefined): string {
  if (group === "legend" || group === "rise") return group;
  return split === undefined ? SEASON_TAB : `split-${split}`;
}

/** A table to keep: its key, the split it counts (none for the season's), and on the grouped split, Legend or Rise. */
export interface Tab {
  key: string;
  split?: number;
  group?: OverallGroup;
}

/** A league's tables: the season's and each split's, and on Overall's grouped split Legend's and Rise's (spec/08). */
export function tabsOf(kind: string, season: Parameters<typeof groupedSplits>[0]): Tab[] {
  const splits: Tab[] = season.splits.map(({ number }) => ({ key: tabKey(number, undefined), split: number }));
  const grouped = kind === "overall" ? groupedSplits(season)?.grouped : undefined;
  const groups: Tab[] = grouped === undefined ? [] : (["legend", "rise"] as const).map((group) => ({ key: tabKey(grouped, group), split: grouped, group }));
  return [{ key: SEASON_TAB }, ...splits, ...groups];
}

/** A season's gameweek as a table counts it: its split, and whether every entry's points are in. */
export interface TabGameweek {
  number: number;
  split: number;
  pointsIn?: boolean;
}

/** The latest gameweek up to `last` with every entry's points in, or null before any is: a week whose points
 *  are part-way through being stored waits, as some members have no row yet (#758). */
export const latestStored = (gameweeks: readonly TabGameweek[], last: number): number | null =>
  gameweeks.filter((gameweek) => gameweek.pointsIn === true && gameweek.number <= last).at(-1)?.number ?? null;

/** First to last gameweek of the season, or of split `split`. */
export function rangeOf(gameweeks: readonly TabGameweek[], split?: number): { first: number; last: number } {
  const numbers = gameweeks.filter((gameweek) => split === undefined || gameweek.split === split).map((gameweek) => gameweek.number);
  if (numbers.length === 0) throw new Error(`The season has no split ${split}.`);
  return { first: Math.min(...numbers), last: Math.max(...numbers) };
}

/** A league's member as its table counts them: their stored gameweeks, and their first. */
export interface TabMember extends LeagueMember {
  firstGameweek: number;
}

/** A row of a tab's table: on Legend's and Rise's, `split` is the split's points beside the season's `total`. */
export interface TabRow {
  entryId: string;
  rank: number;
  /** Places gained (+) or lost since the table at the gameweek stored before; null for one not on it. */
  move: number | null;
  /** Points in the gameweek counted last. */
  week: number;
  total: number;
  split?: number;
}

/**
 * A league's table on `tab`, counted from `start` (a private league's first gameweek) up to the latest gameweek stored,
 * `upTo`, null before there is one to count, and `before` the size of the table at the gameweek stored before it. Ranked on total points and the tie chain (`leagueTable`); a late joiner's
 * row starts with their first gameweek (Craig, 23 Dec 2026). Movement is against the same table at the latest gameweek
 * stored before `upTo`, which held only those whose first gameweek was by then. Legend's and Rise's rank `legend`'s or the rest on
 * season points, Split 1's included, with the split's beside them (spec/08, Legend and Rise).
 */
export function tabTable(members: readonly TabMember[], gameweeks: readonly TabGameweek[], tab: Tab, start: number, legend: ReadonlySet<string>): { upTo: number | null; rows: TabRow[]; before: number } {
  const none = { upTo: null, rows: [], before: 0 };
  // A split whose gameweeks aren't loaded yet has nothing to count.
  if (!gameweeks.some((gameweek) => tab.split === undefined || gameweek.split === tab.split)) return none;
  const seasonRange = rangeOf(gameweeks);
  const range = rangeOf(gameweeks, tab.split);
  const from = Math.max(range.first, start);
  const upTo = latestStored(gameweeks, range.last);
  if (upTo === null || upTo < from) return none;
  const ranked = members.filter((member) => member.firstGameweek <= upTo && (tab.group === undefined || (legend.has(member.entryId) ? "legend" : "rise") === tab.group));
  const tableTo = (counted: readonly LeagueMember[], to: number): (TableRow & { splitTotal?: number })[] =>
    tab.group === undefined ? leagueTable(counted, range, from, to) : legendRiseTable(counted, seasonRange, range, to);
  const table = tableTo(ranked, upTo);
  // A week with no points stored, as one whose every series was moved out, is passed over (#1314).
  const previous = latestStored(gameweeks, upTo - 1);
  const before = previous !== null && previous >= from ? tableTo(ranked.filter((member) => member.firstGameweek <= previous), previous) : [];
  const moves = rankMovement(before, table);
  return {
    upTo,
    before: before.length,
    rows: table.map((row) => ({
      entryId: row.entryId,
      rank: row.rank,
      move: moves.get(row.entryId) ?? null,
      week: row.gameweekPoints,
      total: row.total,
      ...(row.splitTotal === undefined ? {} : { split: row.splitTotal }),
    })),
  };
}
