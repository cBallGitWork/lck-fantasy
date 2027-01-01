// What the Leagues page is fed: the backend's shapes (convex/leagues/tables.ts), as props.

import type { Tier } from "../../../convex/leagues/tiers";
import type { SplitStanding } from "../../parts";

/** A table's tab: the whole season or a split, as the competition names them. */
export type TableTab = string;

/** One of Overall's groups on its grouped tab (spec/08). */
export type OverallGroup = string;

/** The competition's tabs and Overall's groups: competition data, fed in as props, never held here. */
export interface CompetitionTabs {
  /** The competition and season under every league's name: `LCK 2027` (spec/08, The Leagues page). */
  season: string;
  /** Every table's tabs, in order. */
  tabs: readonly TableTab[];
  /** The whole season's tab, which names no split. */
  seasonTab: TableTab;
  /** The tab that splits Overall into its groups. */
  groupedTab: TableTab;
  /** Overall's groups on the grouped tab. */
  groups: readonly OverallGroup[];
}

/** The chase tag on your own row: points to the rank above, or the lead when 1st (`chaseTag`). */
export type ChaseTag = { kind: "chasing"; points: number; rank: number } | { kind: "clear"; points: number };

/** The 20px mark before a league in the list (plate.md, A league's mark): Overall's tier crest, a country's flag, a team's crest, a private league's group. */
export type LeagueMark = { kind: "tier"; tier: Tier } | { kind: "flag"; country: string } | { kind: "crest"; team: string } | { kind: "group" };

/** A league in the list: your rank in it, how it moved, and how many managers it holds. */
export interface LeagueSummary {
  id: string;
  name: string;
  /** Overall, country and team leagues are general; the rest private. */
  kind: "general" | "private";
  mark: LeagueMark;
  /** None until gameweek 1 is final (spec/08, Overall tiers). */
  rank: number | null;
  /** Places gained (+) or lost (−); null when it held. */
  move: number | null;
  size: number;
}

/** Your rank in the split being played, its own row under Overall's; pressed, it opens Overall on that split's tab (spec/08). */
export interface SplitRow extends SplitStanding {
  size: number;
  /** Its table is the one open. */
  open: boolean;
  onOpen: () => void;
  /** Overall's own row pressed: back to the season's tab. */
  onSeason: () => void;
}

/** A player named in a row, as his tile's plate: his team's code, then his name (plate.md, Parts). */
interface NamedPlayer {
  team: string;
  /** The handle he is kept by, where his shown name may be a newer one. */
  id?: string;
  name: string;
}

/** A row of a league's table. */
export interface StandingRow {
  rank: number;
  move: number | null;
  team: string;
  /** The manager's country, for the flag leading the Team cell (spec/16, Flags). */
  country: string;
  managerId: string;
  /** The manager's Captains in the Week column's week: both under Double Captain, none with no team that week; unset until they're read, which drops the column. */
  captains?: readonly NamedPlayer[];
  week: number;
  total: number;
  /** The grouped split's points, beside season points on a group's table. */
  split?: number;
  mine: boolean;
  chase: ChaseTag | null;
  /** On Overall: the manager's tier for the season, shown on its season table (spec/08). */
  tier?: Tier;
}

/** A manager the maker may remove: a row of the table, or a member with none yet. */
export type Removable = Pick<StandingRow, "managerId" | "team">;

/** A member of a private league with no row on its table yet, which its maker may still remove (spec/08). */
export type OffTableMember = Removable & Pick<StandingRow, "country">;

/** A page of a table, its rows in rank order, and how many pages the table holds. */
export interface Standings {
  rows: StandingRow[];
  pages: number;
  /** The split's column beside Total on a group's table, headed with the split's name. */
  splitColumn?: TableTab;
}

/** A week a league's scoring can start from, with its first day (`Week 14 · 10 Feb`). */
export interface ScoringWeek {
  week: number;
  starts: string;
}

interface LeagueBase {
  id: string;
  name: string;
  /** The week in the Week column. */
  week: number;
  /** The Week and Captain columns, and Overall's tier panel, show once the week's deadline has passed (spec/08; `picksShown`). */
  deadlinePassed: boolean;
  openTab: TableTab;
  /** Tables by tab, and on Overall's grouped tab by `tab/group` (`tableKey`). */
  tables: Partial<Record<string, Standings>>;
  /** While it has no table yet: the week it starts and its deadline, or its first day where that is all there is (a league whose scoring hasn't started; everyone Unranked). */
  startsOn?: ScoringWeek;
}

/** Who is in a private league before it has a table (spec/08): his team, his country and the team he supports. */
export interface LeagueMember extends OffTableMember {
  supports: string;
  mine: boolean;
}

export type LeagueView =
  /** A `visitor` reads the table by its address, as anyone may, with no code and nothing to do (spec/08). */
  | (LeagueBase & { kind: "private"; code: string; scoringFrom: number; role: "maker" | "member" | "visitor"; /** Set while it has no table yet: everyone in it, yours first. */ members?: readonly LeagueMember[] })
  | (LeagueBase & { kind: "overall"; openGroup: OverallGroup })
  | (LeagueBase & { kind: "general" });

export type PrivateLeague = Extract<LeagueView, { kind: "private" }>;

/** A private league as both halves of the page hold it: its line in the list and its table. */
export interface PrivateEntry {
  summary: LeagueSummary;
  view: PrivateLeague;
}

/** How many private leagues you're in, and the cap. */
export interface PrivateCount {
  count: number;
  cap: number;
}

/** How a league made or joined here opens: its week, the deadline, and its first tab. */
export type NewTable = Pick<LeagueBase, "week" | "deadlinePassed" | "openTab">;

/** The next open week, then each later one: never empty. */
export type ScoringWeeks = [ScoringWeek, ...ScoringWeek[]];

/** A table's first page: where a table opens, and where a new tab or Find me starts again. */
export const FIRST_PAGE = 1;

/** Where a table sits in `LeagueView.tables`: by tab, and by group on the grouped tab. */
export const tableKey = (tabs: CompetitionTabs, tab: TableTab, group?: OverallGroup) => (group && tab === tabs.groupedTab ? `${tab}/${group}` : tab);
