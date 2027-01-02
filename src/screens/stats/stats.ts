// The Stats list's rules (docs/design/approved/stats/README.md; spec/12, Stats): which rows show,
// in what order, and on which page. Pure, so the page and its tests share them.

import { perGameValue, type Score } from "../../parts";
import { STATS_SEARCH } from "../../paths";
import { ROLE_KEYS, type PersonRole, type RoleKey } from "../../rift";
import { FIGURES, LINE_HEADS, rowsOf, TABS, WORDS } from "./words";

export { FIGURES, TABS };
export type Tab = (typeof TABS)[number];
export type Figures = (typeof FIGURES)[number];
export const [PLAYERS, COACHES, CAPTAINS] = TABS;
export const [TOTALS, PER_GAME] = FIGURES;

/** A line's column: its key in a row's `lines`, and its head. */
export interface Line {
  key: string;
  head: string;
}

const lines = (keys: readonly (keyof typeof LINE_HEADS)[]): readonly Line[] => keys.map((key) => ({ key, head: LINE_HEADS[key] }));

/** The player lines, each a count, in the picture's order. */
export const PLAYER_LINES = lines(["kills", "deaths", "assists", "gd15", "soloKills", "firstBlood", "deathless", "quadra", "steals"]);

/** The coach lines after Series, in the picture's order. */
export const COACH_LINES = lines(["firstTower", "drakes", "barons", "elders", "quickWins"]);

export const linesFor = (tab: Tab) => (tab === PLAYERS ? PLAYER_LINES : COACH_LINES);

/** One player or coach in the list, over the chosen span. */
export interface StatsRow {
  /** His card's id: `/player/faker`, `/coach/kkoma`. */
  id: string;
  name: string;
  team: string;
  role: PersonRole;
  /** None for one never priced, as a player signed mid-split before an admin prices him (#1201). */
  priceM: number | null;
  /** The last move in m: above 0 a rise, below a fall, 0 none. */
  moveM: number;
  /** Null before any team has been held at a deadline. */
  ownedPct: number | null;
  points: number;
  games: number;
  /** In your squad. */
  mine: boolean;
  /** Each line's count, by its key. */
  lines: Readonly<Record<string, number>>;
  /** A coach's series won and lost. */
  series?: Score;
  /** An LEC player's country, for his flag (spec/16, Flags). */
  nationality?: string;
}

/** The columns that sort, besides the lines. */
const FIXED_SORTS = ["priceM", "ownedPct", "points", "games"] as const;
export type SortKey = (typeof FIXED_SORTS)[number] | string;

/** Coaches' Series column, sorted by series won. */
export const SERIES_SORT = "series";

/** Every column a tab can sort by. */
const sortKeys = (tab: Tab): readonly SortKey[] => [...FIXED_SORTS, ...(tab === COACHES ? [SERIES_SORT] : []), ...linesFor(tab).map((l) => l.key)];

/** The phone's Sort key: every column a tab can sort by, each by its head. */
export const sortChoices = (tab: Tab): readonly { value: SortKey; label: string }[] => [
  { value: "priceM", label: WORDS.price },
  { value: "points", label: WORDS.pts },
  { value: "ownedPct", label: WORDS.owned },
  { value: "games", label: WORDS.games },
  ...(tab === COACHES ? [{ value: SERIES_SORT, label: WORDS.series }] : []),
  ...linesFor(tab).map(({ key, head }) => ({ value: key, label: head })),
];

export const ALL = "all";

/** Everything the controls set. */
export interface StatsView {
  tab: Tab;
  figures: Figures;
  role: RoleKey | typeof ALL;
  team: string;
  /** The highest price shown, in m; null for any. */
  maxPrice: number | null;
  span: string;
  search: string;
  sort: SortKey;
  page: number;
}

export const SEASON = "season";

export const START_VIEW: StatsView = {
  tab: PLAYERS,
  figures: TOTALS,
  role: ALL,
  team: ALL,
  maxPrice: null,
  span: SEASON,
  search: "",
  sort: "points",
  page: 1,
};

/**
 * A control's change: any but a page turn starts the list at page 1; a new tab drops Max price, whose box lists only that
 * tab's prices; a tab without the sorted column sorts by points.
 */
export function nextView(view: StatsView, change: Partial<StatsView>): StatsView {
  const newTab = change.tab !== undefined && change.tab !== view.tab;
  const next = { ...view, page: 1, ...(newTab && { maxPrice: START_VIEW.maxPrice }), ...change };
  return sortKeys(next.tab).includes(next.sort) ? next : { ...next, sort: START_VIEW.sort };
}

/** The view as its address's search (`STATS_SEARCH`): only what differs from how the page opens, so a bare `/stats` stays bare. */
export function statsSearch(view: StatsView): Record<string, string | number> {
  const changed = (Object.keys(STATS_SEARCH) as (keyof StatsView)[]).filter((key) => view[key] !== START_VIEW[key]);
  return Object.fromEntries(changed.map((key) => [STATS_SEARCH[key], view[key] as string | number]));
}

/**
 * The view as an address's search left it: each value Stats has, else as the page opens. A stale or hand-typed value
 * opens that control's default, unlogged, as the hub's (`hubFromSearch`): the address is the manager's, not an error.
 * `rowsOn` is the list a view's tab and span hold, whose teams and prices are the ones those boxes offer.
 */
export function statsFromSearch(search: Record<string, unknown>, spans: readonly string[], rowsOn: (view: StatsView) => readonly StatsRow[]): StatsView {
  // The router reads `?find=12` as a number and `?team=T1` as a string; a control's value is either.
  const read = (key: keyof typeof STATS_SEARCH) => {
    const value = search[STATS_SEARCH[key]];
    return typeof value === "number" || typeof value === "string" ? String(value) : undefined;
  };
  const among = <T extends string>(values: readonly T[], key: keyof typeof STATS_SEARCH) => values.find((v) => v === read(key));
  const number = (key: keyof typeof STATS_SEARCH, ok: (n: number) => boolean) => {
    const n = Number(read(key));
    return read(key) !== undefined && ok(n) ? n : undefined;
  };
  const found: Partial<StatsView> = {
    tab: among(TABS, "tab"),
    figures: among(FIGURES, "figures"),
    role: among(ROLE_KEYS, "role"),
    team: read("team"),
    maxPrice: number("maxPrice", Number.isFinite),
    span: among(spans, "span"),
    search: read("search"),
    sort: read("sort"),
    page: number("page", (n) => Number.isInteger(n) && n >= 1),
  };
  const kept = Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined)) as Partial<StatsView>;
  const view = nextView(START_VIEW, { page: START_VIEW.page, ...kept });
  const rows = rowsOn(view);
  return {
    ...view,
    team: teamChoices(rows).includes(view.team) ? view.team : START_VIEW.team,
    maxPrice: view.maxPrice !== null && priceChoices(rows).includes(view.maxPrice) ? view.maxPrice : START_VIEW.maxPrice,
  };
}

/** The rows a page holds. */
const PAGE_SIZE = 20;

/** Points and the lines divide by games under Per game; price, owned and games never do. No price or owned yet sorts as 0. */
function sortValue(row: StatsRow, key: SortKey, figures: Figures): number {
  const divide = (n: number) => (figures === PER_GAME ? perGameValue(n, row.games) : n);
  switch (key) {
    case "ownedPct":
    case "priceM":
      return row[key] ?? 0;
    case "games":
      return row.games;
    case "points":
      return divide(row.points);
    case SERIES_SORT:
      return row.series?.[0] ?? 0;
    default:
      return divide(row.lines[key] ?? 0);
  }
}

/** Whether he has yet to play: an academy player. A coach whose only series was a forfeit has no game, but its points. */
const isUnplayed = ({ games, series }: StatsRow) => games === 0 && (series === undefined || series[0] + series[1] === 0);

/** Whether his points read a dash, not 0: he has yet to play, with none counted from a series still being played. */
export const noPoints = (row: StatsRow) => isUnplayed(row) && row.points === 0;

/** The rows the filters keep, highest first by the sorted column; anyone yet to play last. */
export function listRows(rows: readonly StatsRow[], view: StatsView): StatsRow[] {
  const find = view.search.trim().toLowerCase();
  return rows
    .filter(
      (r) =>
        (view.tab === COACHES || view.role === ALL || r.role === view.role) &&
        (view.team === ALL || r.team === view.team) &&
        (view.maxPrice === null || (r.priceM !== null && r.priceM <= view.maxPrice)) &&
        r.name.toLowerCase().includes(find),
    )
    .sort(
      (a, b) =>
        Number(isUnplayed(a)) - Number(isUnplayed(b)) || sortValue(b, view.sort, view.figures) - sortValue(a, view.sort, view.figures),
    );
}

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** One page of the list, each row with its rank in the whole list. */
export function pageRows(rows: readonly StatsRow[], page: number): (StatsRow & { rank: number })[] {
  const start = (page - 1) * PAGE_SIZE;
  return rows.slice(start, start + PAGE_SIZE).map((row, i) => ({ ...row, rank: start + i + 1 }));
}

/** `1–20 of 104`; nothing for an empty list. */
export function pageLabel(total: number, page: number): string {
  if (total === 0) return "";
  const start = (page - 1) * PAGE_SIZE + 1;
  return rowsOf(start, Math.min(page * PAGE_SIZE, total), total);
}

/** Team's choices: each team the list holds, by code. */
export const teamChoices = (rows: readonly StatsRow[]) => [...new Set(rows.map((r) => r.team))].sort();

/** Max price's choices: each price the list holds, highest first, as FPL's Max cost lists them. */
export const priceChoices = (rows: readonly StatsRow[]) => [...new Set(rows.flatMap((r) => r.priceM ?? []))].sort((a, b) => b - a);
