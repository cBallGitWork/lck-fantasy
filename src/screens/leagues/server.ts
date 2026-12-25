// The server's reads (convex/leagues/page.ts's myLeagues, standings.ts's leagueStandings) as the page's
// shapes (types.ts). Pure, so each is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { api } from "../../../convex/_generated/api";
import type { MyLeague, PageRefusal } from "../../../convex/leagues/page";
import type { EntryCaptains, Standings as StandingsRead, TableGroup } from "../../../convex/leagues/standings";
import { firstPage, groupedSplits, type FirstPageCut } from "../../../convex/leagues/tables";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import { HEADS, momentIn, type SplitStanding } from "../../parts";
import { leagueJoinGo, addressOf } from "../../paths";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import { REGION, SEASON_DATA } from "../../../shared/region";
import { joinLine } from "./forms";
import type { CompetitionTabs, LeagueMark, LeagueSummary, LeagueView, OverallGroup, ScoringWeek, SplitRow, StandingRow, Standings, TableTab, TierPick } from "./types";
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
export function summaryOf(league: MyLeague, seasonTable: StandingsRead | null | undefined): LeagueSummary {
  const mine = myRow(seasonTable);
  const rank = mine?.rank ?? null;
  const mark: LeagueMark =
    league.kind === "overall"
      ? { kind: "tier", tier: tierOf(mine, seasonTable?.rows.length ?? 0) }
      : league.kind === "country"
        ? { kind: "flag", country: league.country }
        : league.kind === "team"
          ? { kind: "crest", team: league.team }
          : { kind: "group" };
  return { id: league.id, name: leagueName(league), kind: league.kind === "private" ? "private" : "general", mark, rank, move: mine?.move ?? null, size: league.size };
}

/** The panel's read (convex/leagues/tierPicksStore.ts). */
type TierPicksRead = FunctionReturnType<typeof api.leagues.tierPicksStore.tierPicksOf>;

/** What pressing a row of the list does to the page: a league's tab opened, its group switched to everyone, and the page gone to its address. */
export interface OpensTable {
  openTab: (league: string, tab: TableTab) => void;
  showAll: (league: string) => void;
  goTo: (league: string) => void;
}

/** Your split's row under Overall's: none before the season's second split. It opens Overall on that split's tab, on everyone's
 *  table, whose rank it shows, not Legend's or Rise's; Overall's own row goes back to the season's (spec/08, Overall tiers). */
export function splitRowOf(leagues: readonly MyLeague[], standing: SplitStanding | undefined, shown: { leagueId: string | undefined; tab: TableTab }, { openTab, showAll, goTo }: OpensTable): SplitRow | undefined {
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
      // Already on Overall, by a bare /leagues or its own address: moving would mount the page afresh and lose the tab.
      if (!onOverall) goTo(overall.id);
    },
  };
}

/** A table's rows as the page draws them; on Overall's season table each with its tier. Their Captains come apart (`withCaptains`). */
export function rowsOf(read: StandingsRead, tiered: boolean): StandingRow[] {
  return read.rows.map((row) => ({
    rank: row.rank,
    move: row.move,
    teamName: row.teamName,
    country: row.country,
    managerId: row.entry,
    week: row.week,
    total: row.total,
    ...(row.split === undefined ? {} : { split: row.split }),
    mine: row.mine,
    chase: row.chase,
    tier: tiered ? tierOf(row, read.rows.length) : undefined,
  }));
}

/** One page of a table: page 1 as `firstPage` cuts it, the rest `pageSize` rows each. Legend's and Rise's
 *  rows carry the split's points, so their table has its column, headed `tab` (spec/08). */
export function pageOf(rows: readonly StandingRow[], page: number, cut: FirstPageCut, tab?: TableTab): Standings {
  const pages = Math.max(1, Math.ceil(rows.length / cut.pageSize));
  const runs = page === 1 ? firstPage(rows, (row) => row.mine, cut) : [rows.slice((page - 1) * cut.pageSize, page * cut.pageSize)];
  return tab !== undefined && rows.some((row) => row.split !== undefined) ? { runs, pages, splitColumn: tab } : { runs, pages };
}

/** A page of a table with each row's Captains, once they're read; as it is before, or where the server gives none. */
export function withCaptains(table: Standings, read: readonly EntryCaptains[] | null | undefined): Standings {
  if (!read) return table;
  const captains = new Map<string, EntryCaptains["captains"]>(read.map((one) => [one.entry, one.captains]));
  return { ...table, runs: table.runs.map((run) => run.map((row) => ({ ...row, captains: captains.get(row.managerId) ?? [] }))) };
}

/** Overall's Captains and buffs by tier as the panel draws them; none before the server has a count (spec/08). A Captain is always a player, so has a handle. */
export const tierPicksRows = (read: TierPicksRead | undefined): TierPick[] =>
  (read?.rows ?? []).map(({ tier, captain, buff }) => ({
    tier,
    captain: captain && { player: { team: captain.team, name: captain.handle! }, share: captain.share },
    buff,
    mine: tier === read?.mine,
  }));

/** The page holding your row: Find me (spec/08). Page 1 where you have none. */
export function pageWithMe(rows: readonly StandingRow[], pageSize: number): number {
  const index = rows.findIndex((row) => row.mine);
  return index < 0 ? 1 : Math.floor(index / pageSize) + 1;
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
export function viewOf(id: string, read: StandingsRead, tab: TableTab, table: Standings | undefined, starts: readonly ScoringWeek[], tierPicks: TierPick[] = []): LeagueView {
  const base = {
    id,
    name: leagueName(read.league),
    week: read.week ?? 0,
    deadlinePassed: read.week !== null,
    openTab: SERVER_TABS.seasonTab,
    tables: table ? { [tab]: table } : {},
  };
  const { league } = read;
  if (league.kind === "overall") return { ...base, kind: "overall", openGroup: league.group === undefined ? "" : WORDS.groups[league.group], tierPicks };
  if (league.kind !== "private") return { ...base, kind: "general" };
  const startsOn = read.week === null ? starts.find((week) => week.week === league.startGameweek) : undefined;
  return { ...base, kind: "private", code: league.code ?? "", scoringFrom: league.startGameweek, role: league.role, startsOn };
}
