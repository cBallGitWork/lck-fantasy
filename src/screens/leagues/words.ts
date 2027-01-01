// Leagues' words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS, ordinal, ptsWord, weekOfSeason } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import type { ChaseTag, CompetitionTabs, TableTab } from "./types";

export const WORDS = {
  title: SCREEN_NAME.leagues,
  /** The list's sections. */
  general: "General",
  private: "Private",
  /** The list's title. */
  yourLeagues: "Your leagues",
  /** The private section before any private league. */
  noneYet: "None yet",
  create: "Create a league",
  join: "Join a league",
  /** A private league's size counts managers. */
  manager: "manager",
  copyLink: "Copy link",
  copyCode: "Copy code",
  /** A copy key, for a moment once the clipboard holds it. */
  copied: "Copied",
  /** Beside a copy key whose clipboard refused. */
  copyFailed: "Couldn't copy",
  admin: "Admin ▾",
  rename: "Rename",
  removeManager: "Remove a manager",
  deleteLeague: "Delete league…",
  leave: "Leave",
  /** Rename's field, for a reader, and its keys. */
  leagueName: "League name",
  save: "Save",
  /** Remove a manager: the key on each row, and Done in Admin's place. */
  remove: "Remove",
  done: "Done",
  /** The Remove sheet's line (spec/08). */
  cantRejoin: "They can't rejoin.",
  /** The tabs, for a reader. */
  table: "Table",
  /** Overall's groups, for a reader. */
  group: "Overall group",
  /** Overall's groups on Split 2's tab, as the LCK's own (spec/08, Legend and Rise), and the whole table. */
  groups: { legend: "Legend", rise: "Rise", all: "All" },
  noTable: "No table yet",
  /** A table that didn't load. */
  tableFailed: "Table didn't load",
  checkConnection: "Check your connection.",
  /** A table on its way, for a reader. */
  tableLoading: "Table loading",
  /** The pager, for a reader. */
  pages: "Pages",
  findMe: "Find me",
  rank: "Rank",
  /** The table's name column: a team's name alone, never its manager's own (spec/08). */
  team: "Team",
  /** Who is in a league before it has a table: the team each supports. */
  supports: "Supports",
  /** Overall's season table: each manager's tier (spec/08). */
  tier: "Tier",
  captain: "Captain",
  total: HEADS.total,
  /** Under a private league's table with two teams on the same total: the way to the rule on what puts one over the other (spec/08, Tables). */
  ties: "How ties are split",
  name: "Name",
  scoringStarts: "Counts from",
  createKey: "Create",
  /** Why Create a league is off once the season's last deadline has passed (spec/08). */
  noWeeksLeft: "No weeks left",
  /** Why Create is off. */
  noName: "No name",
  codeOrLink: "Code or link",
  joinKey: "Join",
  /** Why Join is off. */
  noCode: "No code",
  openLeague: "Open league",
  /** The Join sheet's error: the code finds no league, or one the manager was removed from (spec/08). */
  noSuchCode: "No league with that code",
  /** An address naming no league: `/leagues/nobody`. */
  noSuchLeague: "No such league",
  /** A league its maker deleted, said as it goes, even while you view it (spec/08). */
  leagueDeleted: "League deleted",
  deleteKey: "Delete league",
  /** A league action the server didn't take, for a reason with no line of its own. */
  actionFailed: "Couldn't do that. Try again.",
} as const;

/** `of 212,480`: a general league's size under your rank. */
export const ofSize = (size: string) => `of ${size}`;

/** `Counts from Week 3`: a private league's first week. */
export const scoringFrom = (week: number) => `${WORDS.scoringStarts} ${weekOfSeason(week)}`;

/** `That code is for an LEC league`: a code from another region's league says whose it is (spec/08). */
export const otherRegionCode = (competition: string) => `That code is for an ${competition} league`;

/** `Too many wrong codes. Try again Wed 3:40pm.`: Join paused till the hour is up (spec/08). */
export const joinPausedTill = (when: string) => `Too many wrong codes. Try again ${when}.`;

/** `Too many league changes. Try again Wed 3:40pm.`: the account's league-write limit is reached (spec/09). */
export const leagueWritesTill = (when: string) => `Too many league changes. Try again ${when}.`;

/** `LCK 2027 · Split 1 · from Week 3`: under every league's name, its season, the split on a split's tab, and the week a private league counts from (spec/08), its split unsaid where the tab has just named it. */
export const seasonLine = ({ season, seasonTab }: Pick<CompetitionTabs, "season" | "seasonTab">, tab: TableTab, from?: number) =>
  [season, ...(tab === seasonTab ? [] : [tab]), ...(from === undefined ? [] : [`from ${weekOfSeason(from).replace(`${tab} `, "")}`])].join(DOT);

/** `Week 4 starts Wed 20 Jan 7:45am`: when a league with no table yet starts. */
export const weekStartsOn = (week: number, starts: string) => `${weekOfSeason(week)} starts ${starts}`;

/** `12 managers · scoring from Week 1`: the Delete sheet's line. */
export const deleteLine = (managers: string, week: number) => `${managers}${DOT}scoring from ${weekOfSeason(week)}`;

/** `Week 3 · 13 Jan`: a week scoring can start from, and its first day. */
export const weekChoice = (week: number, starts: string) => weekOfSeason(week) + DOT + starts;

/** `11 / 30`: the name's length of the most it takes. */
export const nameCount = (length: number, max: number) => `${length} / ${max}`;

/** `Private leagues: 2 of 25`. */
export const privateCountLine = (count: number, cap: number) => `Private leagues: ${count} of ${cap}`;

/** `25 leagues already`: why a manager at the cap can't create or join another (spec/08). */
export const atCap = (cap: number) => `${cap} leagues already`;

/** `Leave Flol Discord?`. */
export const leaveTitle = (name: string) => `Leave ${name}?`;

/** `Delete Pub League?`. */
export const deleteTitle = (name: string) => `Delete ${name}?`;

/** `Remove Zeus Juice?` (spec/08). */
export const removeTitle = (team: string) => `Remove ${team}?`;

/** `Remove Zeus Juice`: a row's Remove key, for a reader. */
export const removeLabel = (team: string) => `Remove ${team}`;

/** The chase tag's words: `16 pts to 1st`, `+16 clear` (spec/08). */
export const chaseText = (tag: ChaseTag) => (tag.kind === "clear" ? `+${tag.points} clear` : `${tag.points} ${ptsWord(tag.points)} to ${ordinal(tag.rank)}`);
