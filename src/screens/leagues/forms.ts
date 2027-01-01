// What the league forms do to the manager's leagues, kept apart from how they are drawn.
import type { LeagueMember, LeagueSummary, LeagueView, NewTable, PrivateEntry, PrivateLeague, ScoringWeek } from "./types";
import type { LeagueRefusal } from "../../../convex/leagues/acting";
import type { WrongCode } from "../../../convex/leagues/wrongCodes";
import { momentIn, ownOf } from "../../parts";
import { partsOf } from "../../paths";
import { atCap, joinPausedTill, otherRegionCode, WORDS } from "./words";

/** Which sheet is open over the page, and the league it is about. */
export type OpenForm =
  | { kind: "create" }
  | { kind: "created"; league: PrivateLeague }
  | { kind: "join" }
  | { kind: "leave" | "delete"; id: string }
  | { kind: "remove"; id: string; managerId: string; team: string }
  | null;

/** Every league the manager is in: the list's lines, and each one's table by id. */
export interface MyLeagues {
  list: LeagueSummary[];
  views: Record<string, LeagueView>;
}

export const privateCount = ({ list }: MyLeagues) => list.filter((league) => league.kind === "private").length;

/** Why a manager at the cap can't create or join another (spec/08); nothing below it. */
export const capReason = (count: number, cap: number) => (count >= cap ? atCap(cap) : undefined);

/** Why a league name won't do: none given, spaces alone counting as none (spec/09); nothing when it will. */
export const nameReason = (name: string) => (name.trim() === "" ? WORDS.noName : undefined);

/** How a new league opens: its maker's tables where it scores from this week, or the week it starts where that is still to come. */
export type NewLeagueOpens = { tables: LeagueView["tables"] } | { startsOn: ScoringWeek; members: readonly LeagueMember[] };

/**
 * A new league, its maker alone in it. Scoring from this week, the maker is first of one, on its tables; scoring from a later
 * week, it has no table and no rank yet, and lists who is in it (spec/08).
 */
export function makeLeague(name: string, scoringFrom: number, code: string, table: NewTable, opens: NewLeagueOpens): PrivateEntry {
  const id = code.toLowerCase();
  const started = "tables" in opens;
  return {
    summary: { id, name, kind: "private", mark: { kind: "group" }, rank: started ? 1 : null, move: null, size: 1 },
    view: { kind: "private", id, name, code, scoringFrom, role: "maker", ...table, tables: started ? opens.tables : {}, ...(!started && { startsOn: opens.startsOn, members: opens.members }) },
  };
}

/** A code no league here holds yet: the one given, or it with a count after. */
export function freeCode(code: string, { views }: MyLeagues): string {
  const taken = (c: string) => c.toLowerCase() in views;
  let next = code;
  for (let n = 2; taken(next); n++) next = `${code}-${n}`;
  return next;
}

export const withLeague = ({ list, views }: MyLeagues, { summary, view }: PrivateEntry): MyLeagues => ({
  list: [...list, summary],
  views: { ...views, [view.id]: view },
});

export function withoutLeague({ list, views }: MyLeagues, id: string): MyLeagues {
  return {
    list: list.filter((league) => league.id !== id),
    views: Object.fromEntries(Object.entries(views).filter(([key]) => key !== id)),
  };
}

export function renameLeague({ list, views }: MyLeagues, id: string, name: string): MyLeagues {
  const view = views[id];
  return {
    list: list.map((league) => (league.id === id ? { ...league, name } : league)),
    views: view ? { ...views, [id]: { ...view, name } } : views,
  };
}

/** A league with one manager removed: their row off every table, the league one smaller. */
export function removeManager({ list, views }: MyLeagues, id: string, managerId: string): MyLeagues {
  const view = views[id];
  if (!view) return { list, views };
  const tables = Object.fromEntries(
    Object.entries(view.tables).map(([key, table]) => [key, table && { ...table, rows: table.rows.filter((row) => row.managerId !== managerId) }]),
  );
  return {
    list: list.map((league) => (league.id === id ? { ...league, size: league.size - 1 } : league)),
    views: { ...views, [id]: { ...view, tables } },
  };
}

/** What a league's address opens: one of yours; one you're not in, read as anyone may; one its maker
 *  deleted, which sends you to your leagues; or none. */
type Opened = { kind: "mine" | "visiting"; view: LeagueView } | { kind: "deleted" | "none" };

/** A league's address, member or not, opens its table; a deleted league says so, even as you view it (spec/08; Craig, 8 Dec 2026). */
export function openedAt(mine: MyLeagues, others: Readonly<Record<string, LeagueView>>, deleted: ReadonlySet<string>, id: string): Opened {
  const view = ownOf(mine.views, id);
  if (view) return { kind: "mine", view };
  if (deleted.has(id)) return { kind: "deleted" };
  const theirs = ownOf(others, id);
  return theirs ? { kind: "visiting", view: theirs } : { kind: "none" };
}

/** The code a typed code or link names: a link's last part, any case, past any `?query`, `#part` or trailing `/` a paste brings. */
export const codeOf = (codeOrLink: string) =>
  (partsOf(codeOrLink.trim().replace(/[?#].*$/, "")).pop() ?? "").toUpperCase();

/** The code the Join box opens with: a league link's, a picture's, else none, so Join joins nothing the manager didn't type (spec/08). */
export const joinBoxCode = (linkedCode?: string, pictureCode?: string) => pictureCode ?? (linkedCode ? codeOf(linkedCode) : "");

/** Why Join joined nothing, as the server says it (convex/leagues/page.ts): a code that joined nothing, or Join paused. */
export type JoinRefused = Exclude<WrongCode, { rule: "removed" }> | Extract<LeagueRefusal, { rule: "joinPaused" }>;

/** The line under the Join box: no league, another region's, or paused till a time in `zone`, the manager's (spec/08). */
export function joinLine(refused: JoinRefused, zone: string): string {
  if (refused.rule === "otherRegion") return otherRegionCode(refused.competition);
  if (refused.rule === "joinPaused") return joinPausedTill(momentIn(refused.retryAt, zone));
  return WORDS.noSuchCode;
}

/** What Join does with a code (spec/08, Private leagues). */
type JoinOutcome = { kind: "refused"; refused: JoinRefused } | { kind: "open"; id: string } | { kind: "join"; entry: PrivateEntry };

/**
 * A code for a league the manager is in opens its table; a code for one they were removed from finds nothing, the same as a code
 * no league has, so the ban isn't announced; a code for another region's league names that region; otherwise the league to join
 * (Craig, 17 and 28 Nov, 9 Dec 2026). `elsewhere` holds other regions' codes, each with its competition.
 */
export function joinOutcome(
  mine: MyLeagues,
  joinable: readonly PrivateEntry[],
  removedFrom: ReadonlySet<string>,
  elsewhere: ReadonlyMap<string, string>,
  codeOrLink: string,
): JoinOutcome {
  const code = codeOf(codeOrLink);
  const already = Object.values(mine.views).find((view) => view.kind === "private" && view.code === code);
  if (already) return { kind: "open", id: already.id };
  const competition = elsewhere.get(code);
  if (competition) return { kind: "refused", refused: { rule: "otherRegion", competition } };
  const entry = joinable.find(({ view }) => view.code === code);
  return entry && !removedFrom.has(code) ? { kind: "join", entry } : { kind: "refused", refused: { rule: "noCode", code } };
}
