// The Stats list's rules (docs/design/approved/stats/README.md; spec/12, Stats): which rows show,
// in what order, and on which page. Pure, so the page and its tests share them.

import { TEAMS, type TeamCode } from "../../fixtures/week3";
import { perGameValue, type Score } from "../../parts";
import { STATS_SEARCH } from "../../paths";
import { ROLE_KEYS, type PersonRole, type RoleKey } from "../../rift";
import { FIGURES, LINE_HEADS, rowsOf, TABS } from "./words";

export { FIGURES, TABS };
export type Tab = (typeof TABS)[number];
export type Figures = (typeof FIGURES)[number];
export const [PLAYERS, COACHES] = TABS;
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
  team: TeamCode;
  role: PersonRole;
  priceM: number;
  /** The last move in m: above 0 a rise, below a fall, 0 none. */
  moveM: number;
  form: number;
  ownedPct: number;
  points: number;
  games: number;
  /** In your squad. */
  mine: boolean;
  /** Each line's count, by its key. */
  lines: Readonly<Record<string, number>>;
  /** A coach's series won and lost. */
  series?: Score;
}

/** The columns that sort, besides the lines. */
const FIXED_SORTS = ["priceM", "form", "ownedPct", "points", "games"] as const;
export type SortKey = (typeof FIXED_SORTS)[number] | string;

/** Every column a tab can sort by. */
const sortKeys = (tab: Tab): readonly SortKey[] => [...FIXED_SORTS, ...linesFor(tab).map((l) => l.key)];

export const ALL = "all";

/** Everything the controls set. */
export interface StatsView {
  tab: Tab;
  figures: Figures;
  role: RoleKey | typeof ALL;
  team: TeamCode | typeof ALL;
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

/** A control's change: any but a page turn starts the list at page 1; a tab without the sorted column sorts by points. */
export function nextView(view: StatsView, change: Partial<StatsView>): StatsView {
  const next = { ...view, page: 1, ...change };
  return sortKeys(next.tab).includes(next.sort) ? next : { ...next, sort: START_VIEW.sort };
}

/** The view as its address's search (`STATS_SEARCH`), a part left out while it is as the page opens: `/stats?role=mid&team=T1`. */
export function statsSearch(view: StatsView): Record<string, string> {
  const kept = (Object.keys(STATS_SEARCH) as (keyof StatsView)[]).filter((key) => view[key] !== START_VIEW[key]);
  return Object.fromEntries(kept.map((key) => [STATS_SEARCH[key], String(view[key])]));
}

/**
 * The view an address's search left: each part the page's own, else as the page opens (`START_VIEW`). A tab, role, team,
 * span or sort the page hasn't, or a price or page that isn't one, opens that part's default, unlogged: a stale or
 * hand-typed address is the manager's, not an error. `spans` are the page's own span values.
 */
export function statsFromSearch(search: Record<string, unknown>, spans: readonly string[]): StatsView {
  // The router reads `?page=2` as the number 2 and `?find=123` as 123; both are the text typed.
  const read = (key: keyof StatsView) => {
    const value = search[STATS_SEARCH[key]];
    return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
  };
  const oneOf = <T extends string>(choices: readonly T[], value: string | undefined) => choices.find((c) => c === value);
  const price = Number(read("maxPrice"));
  const page = Number(read("page"));
  const tab = oneOf(TABS, read("tab")) ?? START_VIEW.tab;
  return {
    tab,
    figures: oneOf(FIGURES, read("figures")) ?? START_VIEW.figures,
    role: oneOf<StatsView["role"]>([ALL, ...ROLE_KEYS], read("role")) ?? START_VIEW.role,
    team: oneOf<StatsView["team"]>([ALL, ...(Object.keys(TEAMS) as TeamCode[])], read("team")) ?? START_VIEW.team,
    maxPrice: Number.isFinite(price) && price > 0 ? price : START_VIEW.maxPrice,
    span: oneOf(spans, read("span")) ?? START_VIEW.span,
    search: read("search") ?? START_VIEW.search,
    sort: oneOf(sortKeys(tab), read("sort")) ?? START_VIEW.sort,
    page: Number.isInteger(page) && page >= 1 ? page : START_VIEW.page,
  };
}

/** The rows a page holds. */
const PAGE_SIZE = 20;

/** Points and the lines divide by games under Per game; price, form, owned and games never do. */
function sortValue(row: StatsRow, key: SortKey, figures: Figures): number {
  const divide = (n: number) => (figures === PER_GAME ? perGameValue(n, row.games) : n);
  switch (key) {
    case "priceM":
    case "form":
    case "ownedPct":
    case "games":
      return row[key];
    case "points":
      return divide(row.points);
    default:
      return divide(row.lines[key] ?? 0);
  }
}

/** The rows the filters keep, highest first by the sorted column; academy players (no games) last. */
export function listRows(rows: readonly StatsRow[], view: StatsView): StatsRow[] {
  const find = view.search.trim().toLowerCase();
  return rows
    .filter(
      (r) =>
        (view.tab === COACHES || view.role === ALL || r.role === view.role) &&
        (view.team === ALL || r.team === view.team) &&
        (view.maxPrice === null || r.priceM <= view.maxPrice) &&
        r.name.toLowerCase().includes(find),
    )
    .sort(
      (a, b) =>
        Number(a.games === 0) - Number(b.games === 0) || sortValue(b, view.sort, view.figures) - sortValue(a, view.sort, view.figures),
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

/** Max price's choices: each price the list holds, highest first, as FPL's Max cost lists them. */
export const priceChoices = (rows: readonly StatsRow[]) => [...new Set(rows.map((r) => r.priceM))].sort((a, b) => b - a);
