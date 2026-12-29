// The server's reads (convex/leagues/page.ts's myLeagues, tablePage.ts's leagueTablePage) as the page's
// shapes (types.ts). Pure, so each is tested without a deployment.
import { ConvexError } from "convex/values";
import type { MyLeague, OffTable, PageRefusal } from "../../../convex/leagues/page";
import type { EntryCaptains, StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import type { TableGroup } from "../../../convex/leagues/tabs";
import { groupedSplits, type FirstPageCut } from "../../../convex/leagues/tables";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import { HEADS, momentIn, type SplitStanding } from "../../parts";
import { leagueJoinGo, addressOf } from "../../paths";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import { REGION, SEASON_DATA } from "../../../shared/region";
import { joinLine } from "./forms";
import type { CompetitionTabs, LeagueMark, LeagueSummary, LeagueView, OffTableMember, OverallGroup, ScoringWeek, SplitRow, StandingRow, Standings, TableTab } from "./types";
import { atCap, leagueWritesTill, WORDS } from "./words";

/** Overall's tables on its grouped tab, in the switch's order. */
const TABLE_GROUPS: readonly TableGroup[] = ["legend", "rise", "all"];
const GROUPED = groupedSplits(SEASON_DATA);

/** The season's tabs, from its splits in data/<region>, and Overall's groups on the split its data groups it in. */
export const SERVER_TABS: CompetitionTabs = {
  season: REGION.season,
  tabs: [HEADS.season, ...SEASON_DATA.splits.map((split) => split.name)],
  seasonTab: HEADS.season,
  groupedTab: SEASON_DATA.splits.find((split) => split.number === GROUPED?.grouped)?.name ?? "",
  groups: GROUPED === null ? [] : TABLE_GROUPS.map((group) => WORDS.groups[group]),
};

/** The table a group's switch reads: none off the grouped tab, or before one is chosen (the server opens on your own). */
export function groupArg(tab: TableTab, chosen: OverallGroup | undefined): TableGroup | undefined {
  if (tab !== SERVER_TABS.groupedTab || chosen === undefined) return undefined;
  return TABLE_GROUPS.find((group) => WORDS.groups[group] === chosen);
}

/** A table's page and its first page's cut, from the season's data (spec/08, The Leagues page). */
export const PAGE_CUT: FirstPageCut = SEASON_DATA.settings.leagueTablePage;

/** The split a tab reads: none for the season's, else the split it names. */
export function splitOf(tab: TableTab): number | undefined {
  if (tab === SERVER_TABS.seasonTab) return undefined;
  const split = SEASON_DATA.splits.find((s) => s.name === tab);
  if (split === undefined) throw new Error(`No split is named ${tab}.`);
  return split.number;
}

/** A league's line in the list: its mark, and your rank and move from its season table (none until it
 *  has one, or while it loads). */
export function summaryOf(league: MyLeague, seasonTable: TablePage | null | undefined): LeagueSummary {
  const mine = myRow(seasonTable);
  const rank = mine?.rank ?? null;
  const mark: LeagueMark =
    league.kind === "overall"
      ? { kind: "tier", tier: tierOf(mine, seasonTable?.size ?? 0) }
      : league.kind === "country"
        ? { kind: "flag", country: league.country }
        : league.kind === "team"
          ? { kind: "crest", team: league.team }
          : { kind: "group" };
  return { id: league.id, name: leagueName(league), kind: league.kind === "private" ? "private" : "general", mark, rank, move: mine?.move ?? null, size: league.size };
}

/** What pressing a row of the list does to the page: a league's tab opened, at its address if it isn't the open one, and its group switched to everyone. */
export interface OpensTable {
  openTab: (league: string, tab: TableTab) => void;
  showAll: (league: string) => void;
}

/** Your split's row under Overall's: none before the season's second split. It opens Overall on that split's tab, on everyone's
 *  table, whose rank it shows, not Legend's or Rise's; Overall's own row goes back to the season's (spec/08, Overall tiers). */
export function splitRowOf(leagues: readonly MyLeague[], standing: SplitStanding | undefined, shown: { leagueId: string | undefined; tab: TableTab }, { openTab, showAll }: OpensTable): SplitRow | undefined {
  const overall = leagues.find((league) => league.kind === "overall");
  if (!overall || !standing) return undefined;
  const onOverall = shown.leagueId === overall.id;
  return {
    ...standing,
    size: overall.size,
    open: onOverall && shown.tab === standing.name,
    onSeason: () => openTab(overall.id, SERVER_TABS.seasonTab),
    onOpen: () => {
      openTab(overall.id, standing.name);
      showAll(overall.id);
    },
  };
}

/** The page of a table the server read, its runs as the page draws them; on Overall's season table each row with its
 *  tier. Their Captains come apart (`withCaptains`). */
export function rowsOf(read: TablePage, tiered: boolean): StandingRow[][] {
  return read.runs.map((run) => run.map((row) => drawnRow(row, tiered ? read.size : null)));
}

/** A row as the page draws it, with its tier out of `size` where it has one. */
const drawnRow = (row: StandingsRow, size: number | null): StandingRow => ({
  rank: row.rank,
  move: row.move,
  team: row.teamName,
  country: row.country,
  managerId: row.entry,
  week: row.week,
  total: row.total,
  ...(row.split === undefined ? {} : { split: row.split }),
  mine: row.mine,
  chase: row.chase,
  tier: size === null ? undefined : tierOf(row, size),
});

/** A member with no row on the table yet (`membersOffTable`), as the maker's Remove list draws them. */
export const offTableOf = (member: OffTable): OffTableMember => ({ team: member.teamName, country: member.country, managerId: member.entry });

/** The maker's Remove list off the table: every page read so far, by team name. */
export const offTableListOf = (members: readonly OffTable[]): OffTableMember[] => [...members].sort((a, b) => a.teamName.localeCompare(b.teamName)).map(offTableOf);

/** How many members a page of `membersOffTable` asks for: up to three reads each, so a page stays well inside the
 *  4,096 reads Convex allows a call however big the league (#1169). */
export const OFF_TABLE_PAGE = 500;

/** How many pages a table of `size` rows runs to, one at least. */
export const pagesOf = (size: number, cut: Pick<FirstPageCut, "pageSize">) => Math.max(1, Math.ceil(size / cut.pageSize));

/** The page the server read of a table of `size` rows, cut as page 1 is (`firstPageRanks`). Legend's and Rise's
 *  rows carry the split's points, so their table has its column, headed `tab` (spec/08). */
export function pageOf(runs: StandingRow[][], size: number, cut: FirstPageCut, tab?: TableTab): Standings {
  const pages = pagesOf(size, cut);
  return tab !== undefined && runs.some((run) => run.some((row) => row.split !== undefined)) ? { runs, pages, splitColumn: tab } : { runs, pages };
}

/** A page of a table with each row's Captains, once they're read; as it is before, or where the server gives none. */
export function withCaptains(table: Standings, read: readonly EntryCaptains[] | null | undefined): Standings {
  if (!read) return table;
  const captains = new Map<string, EntryCaptains["captains"]>(read.map((one) => [one.entry, one.captains]));
  return { ...table, runs: table.runs.map((run) => run.map((row) => ({ ...row, captains: captains.get(row.managerId) ?? [] }))) };
}

/** The page holding your row: Find me (spec/08). Page 1 where you have none. */
export function pageWithMe(read: TablePage | null | undefined, pageSize: number): number {
  const rank = myRow(read)?.rank;
  return rank === undefined ? 1 : Math.floor((rank - 1) / pageSize) + 1;
}

/** A private league's link, as Copy link gives it: it opens Join a league with the code in (spec/08). */
export const joinLink = (code: string) => new URL(addressOf(leagueJoinGo(code)), location.origin).href;

/** The line for a league action the server refused, in `zone`, the manager's: the cap, Join paused, the
 *  account's league-write limit, or that it couldn't be done. Anything but a refusal is logged too, never only said (PHILOSOPHY.md). */
export function refusalLine(error: unknown, zone: string): string {
  if (!(error instanceof ConvexError)) {
    console.error("A league action failed:", error);
    return WORDS.actionFailed;
  }
  const refusal = error.data as PageRefusal | WriteRefusal;
  if (refusal.rule === "privateLeagueCap") return atCap(refusal.cap);
  if (refusal.rule === "joinPaused") return joinLine(refusal, zone);
  if (refusal.rule === "tooManyWrites") return leagueWritesTill(momentIn(refusal.retryAt, zone));
  return WORDS.actionFailed;
}

/** A week a new league can count from, with its deadline's day in the manager's zone (`Week 3 · 13 Jan`). */
export const scoringWeekOf = ({ gameweek, deadline }: { gameweek: number; deadline: number }, zone: string): ScoringWeek => ({
  week: gameweek,
  starts: momentIn(deadline, zone, { date: true, time: false, dayName: false }),
});

/**
 * The open league as the page draws it, from its table's read: its name, the week in its Week column
 * (the latest whose deadline has passed), and for a private league its first
 * week, your role, and its code where you're a member. A private league still to start says the week
 * it starts and that week's day, where `starts` knows it.
 */
export function viewOf(id: string, read: TablePage, tab: TableTab, table: Standings | undefined, starts: readonly ScoringWeek[]): LeagueView {
  const base = {
    id,
    name: leagueName(read.league),
    week: read.week ?? 0,
    deadlinePassed: read.week !== null,
    openTab: SERVER_TABS.seasonTab,
    tables: table ? { [tab]: table } : {},
  };
  const { league } = read;
  if (league.kind === "overall") return { ...base, kind: "overall", openGroup: league.group === undefined ? "" : WORDS.groups[league.group] };
  if (league.kind !== "private") return { ...base, kind: "general" };
  const startsOn = read.week === null ? starts.find((week) => week.week === league.startGameweek) : undefined;
  return { ...base, kind: "private", code: league.code ?? "", scoringFrom: league.startGameweek, role: league.role, startsOn };
}
