// The server's reads (convex/leagues/page.ts's myLeagues, standings.ts's leagueStandings) as the page's
// shapes (types.ts). Pure, so each is tested without a deployment.
import { ConvexError } from "convex/values";
import type { MyLeague, PageRefusal } from "../../../convex/leagues/page";
import type { Standings as StandingsRead, StandingsLeague } from "../../../convex/leagues/standings";
import { firstPage, type FirstPageCut } from "../../../convex/leagues/tables";
import { overallTier, type Tier } from "../../../convex/leagues/tiers";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import { HEADS, momentIn } from "../../parts";
import { leagueJoinGo, addressOf } from "../../paths";
import { REGION, SEASON_DATA, TIER_CUTOFFS } from "../../../shared/region";
import { joinLine } from "./forms";
import type { CompetitionTabs, LeagueMark, LeagueSummary, LeagueView, ScoringWeek, StandingRow, Standings, TableTab } from "./types";
import { atCap, leagueWritesTill, supporters, WORDS } from "./words";

/** The season's tabs, from its splits in data/<region>. Overall's Legend and Rise groups aren't read
 *  from the server yet, so no tab is grouped. */
export const SERVER_TABS: CompetitionTabs = {
  season: REGION.season,
  tabs: [HEADS.season, ...SEASON_DATA.splits.map((split) => split.name)],
  seasonTab: HEADS.season,
  groupedTab: "",
  groups: [],
};

/** A table's page and its first page's cut, from the season's data (spec/08, The Leagues page). */
export const PAGE_CUT: FirstPageCut = SEASON_DATA.settings.leagueTablePage;

/** The split a tab reads: none for the season's, else the split it names. */
export function splitOf(tab: TableTab): number | undefined {
  if (tab === SERVER_TABS.seasonTab) return undefined;
  const split = SEASON_DATA.splits.find((s) => s.name === tab);
  if (split === undefined) throw new Error(`No split is named ${tab}.`);
  return split.number;
}

/** A league's name as the page shows it: Overall, the country, `T1 supporters`, or a private league's own. */
export function leagueName(league: MyLeague | StandingsLeague): string {
  switch (league.kind) {
    case "overall":
      return WORDS.overall;
    case "country":
      return league.country;
    case "team":
      return supporters(league.team);
    case "private":
      return league.name;
  }
}

/** Overall's tier for a rank on its whole season table of `ranked` managers; Unranked with no rank. */
export const tierOf = (rank: number | null, ranked: number): Tier => overallTier(rank, ranked, TIER_CUTOFFS);

/** Your row on a league's season table, or none before you hold a rank there. */
const myRow = (read: StandingsRead | null | undefined) => read?.rows.find((row) => row.mine);

/** A league's line in the list: its mark, and your rank and move from its season table (none until it
 *  has one, or while it loads). */
export function summaryOf(league: MyLeague, seasonTable: StandingsRead | null | undefined): LeagueSummary {
  const mine = myRow(seasonTable);
  const rank = mine?.rank ?? null;
  const mark: LeagueMark =
    league.kind === "overall"
      ? { kind: "tier", tier: tierOf(rank, seasonTable?.rows.length ?? 0) }
      : league.kind === "country"
        ? { kind: "flag", country: league.country }
        : league.kind === "team"
          ? { kind: "crest", team: league.team }
          : { kind: "group" };
  return { id: league.id, name: leagueName(league), kind: league.kind === "private" ? "private" : "general", mark, rank, move: mine?.move ?? null, size: league.size };
}

/** A table's rows as the page draws them; on Overall's season table each with its tier. No Captain yet:
 *  the server doesn't read one. */
export function rowsOf(read: StandingsRead, tiered: boolean): StandingRow[] {
  return read.rows.map((row) => ({
    rank: row.rank,
    move: row.move,
    team: row.teamName,
    // Blank, not an error: a manager has no name until their account brings one (convex/leagues/standings.ts).
    manager: row.manager ?? "",
    country: row.country,
    managerId: row.entry,
    week: row.week,
    total: row.total,
    mine: row.mine,
    chase: row.chase,
    tier: tiered ? tierOf(row.rank, read.rows.length) : undefined,
  }));
}

/** One page of a table: page 1 as `firstPage` cuts it, the rest `pageSize` rows each. */
export function pageOf(rows: readonly StandingRow[], page: number, cut: FirstPageCut): Standings {
  const pages = Math.max(1, Math.ceil(rows.length / cut.pageSize));
  const runs = page === 1 ? firstPage(rows, (row) => row.mine, cut) : [rows.slice((page - 1) * cut.pageSize, page * cut.pageSize)];
  return { runs, pages };
}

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

/** A week a new league can count from, with its deadline's day in the manager's zone (`Week 3 · Wed 13 Jan`). */
export const scoringWeekOf = ({ gameweek, deadline }: { gameweek: number; deadline: number }, zone: string): ScoringWeek => ({
  week: gameweek,
  starts: momentIn(deadline, zone, { date: true, time: false }),
});

/**
 * The open league as the page draws it, from its table's read: its name, the week in its Week column
 * (the latest stored), whose deadline has passed once it has one, and for a private league its first
 * week, your role, and its code where you're a member. A private league still to start says the week
 * it starts and that week's day, where `starts` knows it.
 */
export function viewOf(id: string, read: StandingsRead, tab: TableTab, table: Standings | undefined, starts: readonly ScoringWeek[]): LeagueView {
  const base = {
    id,
    name: leagueName(read.league),
    week: read.week ?? 0,
    deadlinePassed: read.week !== null,
    openTab: SERVER_TABS.seasonTab,
    tables: table ? { [tab]: table } : {},
  };
  const { league } = read;
  if (league.kind === "overall") return { ...base, kind: "overall", openGroup: "", tierPicks: [] };
  if (league.kind !== "private") return { ...base, kind: "general" };
  const startsOn = read.week === null ? starts.find((week) => week.week === league.startGameweek) : undefined;
  return { ...base, kind: "private", code: league.code ?? "", scoringFrom: league.startGameweek, role: league.role, startsOn };
}
