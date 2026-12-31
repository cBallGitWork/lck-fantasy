// What the LCK hub is fed: the server's reads (server.ts), or fixtures.ts where there is no server.

import type { SeriesRecord } from "../../../shared/record";
import type { DeadlineAt, Score } from "../../parts";
import type { PersonRole, SlotKey } from "../../rift";
import type { HUB_TABS } from "./words";

export type HubTab = (typeof HUB_TABS)[number];

/** A series on the hub: its day and time in the manager's own zone, and its score once it is over. */
export interface HubSeries {
  id: string;
  day: string;
  local: string;
  home: string;
  away: string;
  score?: Score;
}

/** One week's series, as Fixtures or Results shows them. */
export interface HubWeek {
  /** Its gameweek's number, which the address keeps, so a link to Week 4 stays Week 4 as the weeks turn (spec/12, The pages). */
  week: number;
  label: string;
  /** `20–24 Jan`. */
  dates: string;
  /** Its series are best of this many games: 3 shows `Best of 3`. Unset where they differ, or aren't known yet. */
  bestOf?: number;
  series: HubSeries[];
}

type SeriesResult = "W" | "L";

/** A team's line in its group's table, in the group's order. */
export interface StandingsRow {
  team: string;
  won: number;
  lost: number;
  setsWon: number;
  setsLost: number;
  /** Oldest first. */
  last5: SeriesResult[];
}

export interface StandingsGroup {
  name: string;
  rows: StandingsRow[];
}

/** A stage's matches before its teams are known. */
export interface HubRounds {
  bestOf: number;
  /** Each match's round, `WB Round 1`, and its day and time where they are out. */
  matches: { round: string; day?: string; local?: string }[];
}

/** A stage of the competition (Groups, Play-In, Playoffs): data per competition (spec/10). */
export interface HubStage {
  name: string;
  fixtures: HubWeek[];
  results: HubWeek[];
  /** This week, in `fixtures`: Fixtures opens on it and its ‹ stops there, as past weeks are on Results. */
  thisWeek: number;
  /** The week Results opens on. */
  openResults: number;
  /** When a stage yet to start does, from the competition's data, its day: `Wed 10 Mar`. */
  starts?: string;
  /** Before it starts, its matches by round, where they are out (Craig, 31 Dec 2026). */
  rounds?: HubRounds;
  groups: StandingsGroup[];
  /** Each team's record, as Fixtures shows it: over the stage's whole split so far, where Standings is the stage's
   *  alone (Craig, 30 Dec 2026), and as the Series page counts it. */
  records: Partial<Record<string, SeriesRecord>>;
}

export interface RosterMember {
  /** The player card's or coach card's id. */
  id: string;
  name: string;
  role: PersonRole;
  /** Absent until his price is set. */
  priceWon?: number;
  /** One of your nine: his row is marked. */
  mine?: boolean;
}

/** One roster: the LCK team, or its academy in LCK CL. */
export interface Roster {
  name: string;
  league: string;
  members: RosterMember[];
}

export interface TeamRosters {
  team: string;
  lck: Roster;
  academy?: Roster;
}

interface Headline {
  headline: string;
  date: string;
  url: string;
}

export interface HubNews {
  source: string;
  headlines: Headline[];
  moreUrl: string;
}

/** One of your starters, as a series he plays in marks him (approved/lck-hub/, What binds 8). */
export interface HubStarter {
  team: string;
  name: string;
  /** The role he plays: a Flex's own. */
  role: SlotKey;
  captain?: boolean;
  /** His news flag and the day it holds for: `Not starting`, `Wed`. */
  news?: { flag: string; day: string };
}

export interface LckHubData {
  title: string;
  /** The next deadline and the one after, which the countdown turns to; null once there is none. */
  deadline: (DeadlineAt & { countdown: string }) | null;
  nextDeadline: DeadlineAt | null;
  /** The stage being played, which the page opens on. */
  openStage: number;
  stages: HubStage[];
  teams: TeamRosters[];
  /** Null when the source can't be reached: the headlines hide (Craig, 9 Dec 2026). */
  news: HubNews | null;
  /** Your starters, and the week their lineup is for: its stage (an index into `stages`) and its Fixtures week's
   *  label, since two stages may each have a `Week 1`. None for a visitor, a manager with no team here, or a page
   *  that doesn't read them. Never the bench. */
  yours?: { stage: number; week: string; starters: HubStarter[] };
}
