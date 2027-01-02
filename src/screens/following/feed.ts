// What the Following page shows, as plain data and plain functions, so each control is tested
// without a browser. The backend feeds `FollowingData` later (#89, #90); the page takes it as props.
import type { BuffEffect } from "../../../convex/squads/buffs";
import { sum } from "../../../shared/sum";
import type { TeamCode } from "../../fixtures/week3";
import type { Go } from "../../paths";
import { type CheerKind, DOT, hitPts, type Score, weekName } from "../../parts";
import { captainSum, ptsSoFar, transferCount, WORDS } from "./words";

/** A manager, as the page names them: by their team's name, never their own (spec/08, Leagues). */
export interface Manager {
  id: string;
  team: string;
  /** The team they support, whose crest stands by their name; unset for one the data no longer has. */
  supports?: TeamCode;
}

export interface When {
  local: string;
}

/** A player's points in a series; `captain` when he took the multiplier, with his points before it, and the multiplier where it isn't the season's own, as under Double Captain. */
export interface SeriesPlayer {
  /** The id he is kept by, which his cake goes by. */
  id?: string;
  name: string;
  team: TeamCode;
  /** His card, a coach's his team's. */
  go: Go;
  points: number;
  captain?: { before?: number; by?: number };
}

/** A followed manager's points at the end of a series, his players in role order. */
export interface SeriesItem {
  kind: "series";
  id: string;
  manager: Manager;
  points: number;
  /** The series' own id, which its page goes by. */
  seriesId: string;
  home: TeamCode;
  away: TeamCode;
  score: Score;
  bigCaptain?: boolean;
  players: SeriesPlayer[];
  /** Unset until its end is stored. */
  ended?: When;
}

export interface Swap {
  out: string;
  in: string;
  /** Each one's team, so a row names him as team bar, code, name (plate.md, Rules 4). */
  teams: { out: TeamCode; in: TeamCode };
  /** The ids they are kept by, which their cakes go by. */
  ids?: { out: string; in: string };
  /** Each one's card. */
  go: { out: Go; in: Go };
  /** What it has gained so far (`swapGains`). */
  soFar: number;
}

/** A buff played at a deadline: its name, and its effect, which picks its icon. */
export interface FeedBuff {
  name: string;
  effect: BuffEffect;
}

/** A followed manager's moves at the deadline: buff, transfers, the points taken, each swap so far. */
export interface DeadlineItem {
  kind: "deadline";
  id: string;
  manager: Manager;
  buff?: FeedBuff;
  transfers: number;
  /** Points taken for extra transfers (6 shows as −6). */
  hit?: number;
  swaps: Swap[];
}

export type FeedItem = SeriesItem | DeadlineItem;

export interface FeedWeek {
  week: number;
  notFinal?: boolean;
  /** The week's deadline, once, as a dated line over its deadline rows. */
  deadline?: When;
  /** Its rows can be cheered or jeered: the live week, or last week's until the next starts (spec/14). */
  cheerable: boolean;
  /** Newest first. */
  items: FeedItem[];
}

export interface CheerLine {
  id: string;
  kind: CheerKind;
  /** Filled with the receiver's numbers. */
  text: string;
}

/** What a picker needs of a manager you can cheer or jeer: the week so far and the lines that fit it. */
interface CheerReceiver {
  pointsSoFar: number;
  lines: CheerLine[];
}

/** A cheer or jeer received: its kind, its line, its sender. No sponsor sends one (spec/14, 23 Dec 2026). */
export interface ReceivedCheer {
  id: string;
  kind: CheerKind;
  text: string;
  from: Manager;
}

export interface FollowingData {
  /** The gameweek cheers and jeers are sent and parked for; unset before the first deadline. */
  week?: number;
  feed: FeedWeek[];
  requests: Manager[];
  cheers: ReceivedCheer[];
  /** More were sent than `cheers` holds, the newest. */
  moreCheers?: boolean;
  following: Manager[];
  /** The managers you've asked to follow who haven't answered, each with Cancel: they count towards `followCap` (spec/14). */
  waiting: Manager[];
  followers: Manager[];
  /** The managers you've blocked, each with Unblock (spec/14: a block can be undone). */
  blocked: Manager[];
  /** How many a manager may follow, data per competition (spec/14). */
  followCap: number;
  /** The Captain's multiplier, data per competition. */
  captainMultiplier: number;
  /** The cheer or jeer you have sent each manager this week, by manager id. */
  sent: Record<string, CheerKind>;
  receivers: Record<string, CheerReceiver>;
}

/** Swaps a deadline row lists before `+ 2 more ›`, and on a phone none until `Show` (the picture). */
export const SWAPS_SHOWN = 3;

/** `Double Captain, 5 transfers, −18 pts`, `2 transfers, −6 pts`, `no transfers`. */
export function movesSummary(item: DeadlineItem): string {
  const transfers = item.transfers === 0 ? WORDS.noTransfers : transferCount(item.transfers);
  return [item.buff?.name, transfers, item.hit ? hitPts(item.hit) : undefined].filter(Boolean).join(", ");
}

/** The Captain's sum, written once by his total: `12 × 1.5`; none for anyone else, or where his points before it aren't held. */
export function captainNote(p: SeriesPlayer, multiplier: number): string | undefined {
  return p.captain?.before === undefined ? undefined : captainSum(p.captain.before, p.captain.by ?? multiplier);
}

/** A deadline has a row only where the manager made a transfer or played a buff (What binds 7; spec/14). */
const hasRow = (item: DeadlineItem) => item.transfers > 0 || item.buff !== undefined;

/** A week's rows as the page lays them: its series rows, then its deadline rows under the week's deadline. */
export function weekRows(week: FeedWeek): { series: SeriesItem[]; deadline: DeadlineItem[] } {
  return {
    series: week.items.filter((item): item is SeriesItem => item.kind === "series"),
    deadline: week.items.filter((item): item is DeadlineItem => item.kind === "deadline" && hasRow(item)),
  };
}

/** What a deadline's swaps have gained between them so far. */
export const gainSoFar = (item: DeadlineItem): number => sum(item.swaps.map((swap) => swap.soFar));

/** A big Captain's row, drawn bigger than the rest: with two Captains, the one with more. None in a series without one. */
export function bigCaptainOf({ bigCaptain, players }: SeriesItem): SeriesPlayer | undefined {
  return bigCaptain ? players.filter((p) => p.captain).sort((a, b) => b.points - a.points)[0] : undefined;
}

/** The rows of a week that carry `Cheer / Jeer`: each manager's newest, so the one key shows once (spec/14). None in a week past cheering. */
export function keyedRows(week: FeedWeek): ReadonlySet<string> {
  if (!week.cheerable) return new Set();
  const { series, deadline } = weekRows(week);
  const newest = new Map<string, string>();
  for (const { id, manager } of [...series, ...deadline]) if (!newest.has(manager.id)) newest.set(manager.id, id);
  return new Set(newest.values());
}

/** A picker's line under its title, which names the team: `Week 3 · 31 pts so far, no transfers`. */
export function receiverLine(data: FollowingData, manager: Manager): string {
  const moves = data.feed
    .find((w) => w.week === data.week)
    ?.items.find((i): i is DeadlineItem => i.kind === "deadline" && i.manager.id === manager.id);
  const points = data.receivers[manager.id]?.pointsSoFar;
  const soFar = [points !== undefined && ptsSoFar(points), moves && movesSummary(moves)].filter(Boolean).join(", ");
  return [data.week !== undefined && weekName(data.week), soFar].filter(Boolean).join(DOT);
}

// The page's controls, each a step from one FollowingData to the next.

const without = (list: Manager[], id: string) => list.filter((m) => m.id !== id);

/** Accepting a request makes its sender a follower. */
export function accept(data: FollowingData, id: string): FollowingData {
  const asker = data.requests.find((m) => m.id === id);
  if (!asker) return data;
  return { ...data, requests: without(data.requests, id), followers: [...data.followers, asker] };
}

export const decline = (data: FollowingData, id: string): FollowingData => ({ ...data, requests: without(data.requests, id) });

/** Unfollowing takes the manager out of Following and their rows out of the feed. */
export function unfollow(data: FollowingData, id: string): FollowingData {
  const feed = data.feed.map((w) => ({ ...w, items: w.items.filter((i) => i.manager.id !== id) })).filter((w) => w.items.length > 0);
  return { ...data, following: without(data.following, id), feed };
}

/** Cancel takes a request you sent, still waiting, off the list. */
export const cancelRequest = (data: FollowingData, id: string): FollowingData => ({ ...data, waiting: without(data.waiting, id) });

/** Remove takes a follower off the list. */
export const removeFollower = (data: FollowingData, id: string): FollowingData => ({ ...data, followers: without(data.followers, id) });

/** Block takes a follower off the list and onto the blocked. */
export function block(data: FollowingData, id: string): FollowingData {
  const follower = data.followers.find((m) => m.id === id);
  if (!follower) return data;
  return { ...removeFollower(data, id), blocked: [...data.blocked, follower] };
}

/** Unblock takes a manager off the blocked; they can ask to follow again. */
export const unblock = (data: FollowingData, id: string): FollowingData => ({ ...data, blocked: without(data.blocked, id) });

/** One cheer or jeer per manager a gameweek: a second is refused, never sent silently. */
export function sendCheer(data: FollowingData, id: string, kind: CheerKind): FollowingData {
  if (data.sent[id]) throw new Error(`A cheer or jeer has already gone to ${id} this week.`);
  return { ...data, sent: { ...data.sent, [id]: kind } };
}
