// What Home shows, as the backend will feed it (issue #80's one query). Fixtures fill it until then.

import type { BuffEffect } from "../../../convex/squads/buffs";
import type { Stream } from "../../fixtures/streams";
import type { Countdown } from "../../fixtures/weeks";
import type { CheerKind, FactKind as DrawnFact, Score, SeriesRow, SplitStanding, Standing } from "../../parts";
import type { Go } from "../../paths";
import type { Mark, PersonRole, RoleKey, SlotKey } from "../../rift";

/** Every fact Home names with its mark: Star, Flop and All managers' (approved/home/, What binds 7). */
export type FactKind = Exclude<DrawnFact, "killer"> | "captained";

/** A player named in a row: his team's bar and code, then his name, `T1 Faker`; a dot when he is yours. */
export interface Named {
  /** The id he is kept by, which his cake goes by. */
  id?: string;
  name: string;
  team: string;
  /** His card. */
  go?: Go;
  mine?: boolean;
}

/** A buff played: its effect, its name and its one line (spec/06), the hover on what it marks. */
export interface PlayedBuff {
  effect: BuffEffect;
  name: string;
  does: string;
}

/** A starter who may not play: his role (a Flex's own), the admin's flag and its note, `Not starting` `Wed`. */
export interface Doubt extends Named {
  role: PersonRole;
  flag: string;
  note: string;
}

/** The side column's first panel (What binds 6). */
export interface HomeDeadline {
  week: number;
  /** The manager's time: `Wed 7:45am`. */
  local: string;
  countdown: Countdown;
  /** No team is saved for the split and one can be picked: the one key is Pick your squad (spec/12, Home). */
  needsTeam?: true;
  /** Null in an unlimited week. */
  freeTransfers: number | null;
  /** The buff played for this week, before its deadline. */
  buff?: PlayedBuff;
  /** Each starter who may not play; never the bench. */
  doubts: Doubt[];
  /** The three deadlines after this one (deadlines.ts); `split` names one in the next split: `Split 2`. */
  next: { week: number; split?: string; local: string }[];
}

/** A followed manager's series in the week, as the Following panel lists it. */
export interface FeedItem {
  id: string;
  managerId: string;
  manager: string;
  /** `GEN v KT`. */
  series: string;
  points: number;
}

/** The latest cheer or jeer received, on its LED panel. */
export interface Received {
  cheer: CheerKind;
  line: string;
  from: string;
  week: number;
}

export interface HomeFollowing {
  week: number;
  final: boolean;
  /** Its rows can be cheered or jeered. */
  cheerable: boolean;
  items: FeedItem[];
  received?: Received;
}

/** One of All managers' facts: Most captained as a share of managers, Most bought and Most sold as counts. */
interface ManagersFact extends Named {
  kind: "captained" | "bought" | "sold";
  /** A share in per cent for Most captained; a count of managers otherwise. */
  value: number;
}

/** All managers' facts for one week: Most captained under the week it was set for; bought and sold under `Week N so far`. */
export interface ManagersWeek {
  week: number;
  soFar: boolean;
  facts: ManagersFact[];
}

/** A star or flop: his points and effective ownership, in per cent. */
export interface WeekPick extends Named {
  points: number;
  eoPct: number;
}

/** The side column's week panel (What binds 7). */
export interface HomeWeek {
  week: number;
  final: boolean;
  points: number;
  /** Null before anyone has scored: a dash (Craig, 9 Dec 2026). */
  average: number | null;
  /** Null before anyone has scored, as the Average. */
  highest: number | null;
  /** The id of the manager with the week's Highest: Highest › opens his team for the week (Craig, 8 Dec 2026).
   *  Null while he has no page to open. */
  highestBy: string | null;
  /** The buff on in this week, a tag by the total. */
  buff?: string;
  /** The last finished week's star and flop, the same for every manager (spec/12); more than one each when still tied.
   *  Absent until Week 1 is final (Craig, 8 Dec 2026). */
  starFlop?: { week: number; stars: WeekPick[]; flops: WeekPick[] };
}

/** One of your leagues: its rank and move, null before you hold a rank there. */
export interface HomeLeague {
  id: string;
  name: string;
  rank: number | null;
  move: number | null;
}

export interface HomeShared {
  team: string;
  /** Overall as a LoL tier (spec/08): the tier, its rank and move. */
  overall: Standing;
  /** Your rank in the split being played, from the season's second split (spec/08). */
  overallSplit?: SplitStanding;
  /** Null once the season's last has passed. */
  deadline: HomeDeadline | null;
  /** The week's series, as Points' panel. */
  series: { week: number; rows: SeriesRow[] };
  /** Null with no finished series to list. */
  following: HomeFollowing | null;
  /** Following's empty line is then `You follow no one`, not `No series yet`. */
  followsNoOne: boolean;
  /** How many managers wait for your yes to follow you. */
  requests: number;
  /** Empty with nothing counted, and between the splits. */
  managers: ManagersWeek[];
  /** Null before the team's first deadline. */
  week: HomeWeek | null;
  leagues: HomeLeague[];
}

interface LiveSeries {
  home: string;
  away: string;
  score: Score;
  game: number;
  /** Unset where the league page doesn't say. */
  bestOf?: number;
}

/** Your player in the live series: his points so far, the Captain's before ×1.5, as Points shows a series. */
export interface InSeries extends Named {
  mark?: Mark;
  points: number;
}

export interface HomeLiveData extends HomeShared {
  state: "live";
  live: LiveSeries;
  streams: Stream[];
  /** The manager's remembered pick. */
  pickedStream: string;
  inSeries: InSeries[];
  /** The buff played in the live series' week: Double Captain's C reads ×2. */
  liveBuff?: PlayedBuff;
}

/** A lineup card: Card view's, with the week's opponents. */
interface LineupPlayer {
  slot: SlotKey;
  /** The id he is kept by, which his cake goes by. */
  id?: string;
  name: string;
  team: string;
  /** His card. */
  go?: Go;
  /** The role a Flex plays. */
  plays?: RoleKey;
  mark?: Mark;
  /** His news flag: `Not starting`. */
  news?: string;
  /** The coach's multiplier while Coach Diff is on. */
  times?: number;
  opponents: string[];
}

/** A bench player, in his order. */
interface BenchPlayer {
  role: PersonRole;
  /** The id he is kept by, which his cake goes by. */
  id?: string;
  name: string;
  team: string;
  /** His card. */
  go?: Go;
  opponents: string[];
}

export interface HomeIdleData extends HomeShared {
  state: "idle";
  lineupWeek: number;
  /** The buff played in the lineup's week. */
  lineupBuff?: PlayedBuff;
  /** The nine are picked in this browser for a new split and wait to be saved (spec/12, Home). */
  unsaved?: true;
  /** Empty, as the bench, until a team is picked for the split (spec/03). */
  lineup: LineupPlayer[];
  bench: BenchPlayer[];
}

/** Between the splits (approved/between-splits/, Home): no deadline to work to, no lineup and no series. */
export interface HomeBreakData extends HomeShared {
  state: "break";
  deadline: null;
  /** The split that ended: `Split 1`. */
  over: string;
  /** The next split, once its dates are out: when its transfers open, and its first deadlines. */
  next: { split: string; opens: string; countdown: string; deadlines: HomeDeadline["next"] } | null;
  /** The season's points; null with none yet. */
  seasonPoints: number | null;
}

export type HomeData = HomeLiveData | HomeIdleData | HomeBreakData;
