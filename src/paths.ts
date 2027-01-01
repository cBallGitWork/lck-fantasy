// Every screen's path, in one home: the router, the top bar and every link read it. Each is inside its
// region: the router puts the region's address in front (`/lck/points`, #738).

import { INVITE_PATH } from "../shared/invite";
import { CLOSED_REGION, REGION_BASE } from "../shared/region";

export const PATHS = {
  home: "/",
  pickTeam: "/pick-team",
  /** The front door: a visitor picks a squad, then signs up on Save team (spec/09), as UCL Fantasy's /create-team. */
  createTeam: "/create-team",
  /** A closed test's personal link: the front door, its code sent on Save team (spec/10, The road to launch). */
  invite: INVITE_PATH,
  transfers: "/transfers",
  points: "/points",
  /** Points for one week, so a week can be linked: `/points/2`. */
  pointsWeek: "/points/$week",
  leagues: "/leagues",
  league: "/leagues/$leagueId",
  /** A private league's link: Join a league opens with its code in (spec/08). */
  leagueJoin: "/leagues/join/$code",
  stats: "/stats",
  live: "/live",
  series: "/series/$seriesId",
  /** Compare, opened from a player's or a coach's card: `/compare/faker`. */
  compare: "/compare/$playerId",
  priceChanges: "/price-changes",
  /** One week's new prices, so a week can be linked: `/price-changes/4`. */
  priceChangesWeek: "/price-changes/$week",
  settings: "/settings",
  /** The league's own page; the region's bare address, `/lck`, is its Home (spec/16; Craig, 9 Dec 2026). */
  hub: "/schedule",
  playerCard: "/player/$playerId",
  coachCard: "/coach/$coachId",
  profile: "/manager/$managerId",
  following: "/following",
  privacy: "/privacy",
  terms: "/terms",
  /** Help's guide and Rules; `/help#prices` opens one rule (spec/12, Help). */
  help: "/help",
  /** The admin section: Sim and Alerts, for a signed-in admin account (#617), with no picture (Craig, 19 Nov 2026). */
  admin: "/admin",
} as const;

export type ScreenKey = keyof typeof PATHS;

/** Each screen's name: the top bar's label and the tab's title (`Pick Team · Flol`). */
export const SCREEN_NAME: Record<ScreenKey, string> = {
  home: "Home",
  pickTeam: "Pick Team",
  createTeam: "Pick your squad",
  invite: "Pick your squad",
  transfers: "Transfers",
  points: "Points",
  pointsWeek: "Points",
  leagues: "Leagues",
  league: "Leagues",
  leagueJoin: "Leagues",
  stats: "Stats",
  live: "Live",
  series: "Series",
  compare: "Compare",
  priceChanges: "Price changes",
  priceChangesWeek: "Price changes",
  settings: "Settings",
  /** `Schedule` in both regions (spec/12, LCK hub; spec/16). */
  hub: "Schedule",
  playerCard: "Player",
  coachCard: "Coach",
  profile: "Manager",
  following: "Following",
  privacy: "Privacy",
  terms: "Terms",
  help: "Help",
  admin: "Admin",
};

/** The pages a visitor opens only once signed in: signed out, each shows the signed-out window (spec/12, Home; Craig,
 *  9 Dec 2026), Live too (Craig, 23 Dec 2026).
 *  A league's own table by its address still shows, and a league's join link goes to the front door (spec/08). */
export const MEMBERS_ONLY: readonly ScreenKey[] = [
  "pickTeam", "transfers", "points", "pointsWeek", "leagues", "live", "following", "settings",
];

/** Whether a route is one of them. */
export const membersOnly = (routeId: string | undefined) => MEMBERS_ONLY.some((key) => PATHS[key] === routeId);

/** The product's name, the tab's title on a page with none of its own. */
export const PRODUCT = "Flol";

/** A path's parts: `/points/2/` gives `["points", "2"]`. */
export const partsOf = (path: string) => path.split("/").filter(Boolean);

const paramsIn = (shape: readonly string[]) => shape.filter((p) => p.startsWith("$")).length;

/** Every screen and its path as parts, the fewest `$params` first, so `/leagues/join/x` is never read as a league. */
const SHAPES = (Object.keys(PATHS) as ScreenKey[]).map((key) => ({ key, shape: partsOf(PATHS[key]) })).sort((a, b) => paramsIn(a.shape) - paramsIn(b.shape));

/** The screen whose path these parts fit, whatever its capitals. */
const shapeOf = (parts: readonly string[]) => SHAPES.find(({ shape }) => shape.length === parts.length && shape.every((p, i) => p.startsWith("$") || p === parts[i]?.toLowerCase()));

/** The screen at an address; none where it is no page's. */
export const screenAt = (path: string): ScreenKey | undefined => shapeOf(partsOf(path))?.key;

/**
 * A page's one address (spec/12, The pages; Craig, 9 Dec 2026): a typed one with a trailing slash, capitals or a week's
 * leading zero gives it, `/Points/02/` gives `/points/2`. A param other than a week (a manager's id, a league's code) keeps
 * its case. An address that is no page's comes back as it was, for Not found.
 */
export function canonicalPath(path: string): string {
  const parts = partsOf(path);
  const found = shapeOf(parts);
  if (!found) return path;
  const fixed = found.shape.map((p, i) => {
    const typed = parts[i] ?? "";
    if (p === "$week" && /^\d+$/.test(typed)) return String(Number(typed));
    return p.startsWith("$") ? typed : p;
  });
  return `/${fixed.join("/")}`;
}

/** The tab's title for a route (`/pick-team` gives `Pick Team · Flol`); the product's name alone for any other. */
export function pageTitle(routeId: string | undefined): string {
  const key = (Object.keys(PATHS) as ScreenKey[]).find((k) => PATHS[k] === routeId);
  return key ? tabTitle(SCREEN_NAME[key]) : PRODUCT;
}

/** A page's name in the tab: `Pick Team · Flol`. */
export const tabTitle = (name: string) => `${name} · ${PRODUCT}`;

/** The `$params` a path names: `"/series/$seriesId"` gives `"seriesId"`. */
type ParamName<P extends string> = P extends `${string}$${infer Name}/${infer Rest}`
  ? Name | ParamName<Rest>
  : P extends `${string}$${infer Name}`
    ? Name
    : never;

type GoTo<P extends string> = ([ParamName<P>] extends [never] ? { to: P; params?: never } : { to: P; params: Record<ParamName<P>, string> }) & {
  /** A place on the page, after `#`: `/help#prices`. */
  hash?: string;
  /** The query, after `?`: a card's opener, `?from=pickTeam`. A number is passed as one, since the router quotes text that looks like it: `?week=%223%22`. */
  search?: Record<string, string | number>;
};

/** Where a link goes inside Flol: a screen's path and every param it names, checked by the typecheck. */
export type Go = { [K in ScreenKey]: GoTo<(typeof PATHS)[K]> }[ScreenKey];

/** A link's path with its `$params` filled in. */
export function pathTo(go: Go): string {
  const params: Record<string, string> = go.params ?? {};
  const path = go.to.replace(/\$(\w+)/g, (_, name: string) => encodeURIComponent(params[name] ?? ""));
  const query = go.search ? `?${new URLSearchParams(Object.entries(go.search).map(([key, value]) => [key, String(value)]))}` : "";
  return `${path}${query}${go.hash ? `#${go.hash}` : ""}`;
}

/** A link's whole address on this site, its region's in front, for what the router doesn't write: a copied link, a step in the history. */
export const addressOf = (go: Go): string => insideRegion(pathTo(go));

/** Whether an address is a region's: `/lck` and `/LCK/points` are `/lck`'s. */
const isIn = (address: string, base: string) => base !== "" && `${address.toLowerCase()}/`.startsWith(`${base}/`);

/** A path inside a region as its whole address: `/points` in `/lck` gives `/lck/points`, its Home `/lck`. The address of a region the site doesn't open stays, for its page to say so. */
export const insideRegion = (path: string, base = REGION_BASE): string =>
  base === "" || (CLOSED_REGION && isIn(path, `/${CLOSED_REGION.toLowerCase()}`)) ? path : `${base}${path === "/" ? "" : path}`;

/** The way back: `/lck/points` in `/lck` gives `/points`, and an address with no region's stays. */
export const outOfRegion = (address: string, base = REGION_BASE): string => (isIn(address, base) ? address.slice(base.length) || "/" : address);

/** The search key a card opens with, naming the page that opened it: `/player/faker?from=pickTeam`. */
export const CARD_FROM_SEARCH = "from";

/** The pages whose card keys differ (spec/12, The player card, Buttons): from Pick Team its keys, from Points only Compare,
 *  from Pick your squad a Buy back to it (#1203). Any other opener gives none. */
const CARD_OPENERS = ["pickTeam", "points", "createTeam"] as const;
export type CardFrom = (typeof CARD_OPENERS)[number];

/** The opener a card's route reads from its search; none for any other page. */
export function cardFrom(search: Record<string, unknown>): CardFrom | undefined {
  const from = search[CARD_FROM_SEARCH];
  return CARD_OPENERS.find((opener) => opener === from);
}

/** A player's card, or the coach's card for a coach, naming the page that opens it where its keys follow it. */
export function cardGo(id: string, coach: boolean, from?: CardFrom): Go {
  const search = from && { search: { [CARD_FROM_SEARCH]: from } };
  return coach ? { to: PATHS.coachCard, params: { coachId: id }, ...search } : { to: PATHS.playerCard, params: { playerId: id }, ...search };
}

/** The search key Transfers opens with one of the nine already sold under, by slot or by player: `/transfers?sell=coach`, `/transfers?sell=faker`. */
export const SELL_SEARCH = "sell";

/** Transfers with one of the nine already sold, as a card's Sell opens it. */
export const transfersSelling = (slotOrId: string) => `${PATHS.transfers}?${SELL_SEARCH}=${encodeURIComponent(slotOrId)}`;

/** The search key Transfers opens with a player not in the nine picked under, its list on his role: `/transfers?buy=chovy`. */
export const BUY_SEARCH = "buy";

/** Transfers on a player's role with him picked, as a card's Buy opens it (Craig, 1 Dec 2026, on #585). */
export const transfersBuying = (id: string) => `${PATHS.transfers}?${BUY_SEARCH}=${encodeURIComponent(id)}`;

/** Where a card's Buy goes: from Pick your squad back there on his role with him shown, for anyone with no team to transfer
 *  him into (#1203); from any other page Transfers. */
export const buyingFrom = (id: string, from?: CardFrom) => (from === "createTeam" ? `${PATHS.createTeam}?${BUY_SEARCH}=${encodeURIComponent(id)}` : transfersBuying(id));

/** The search key a page keeps its open tab under, so a reload opens it again: `/series/t1-gen?tab=Events` (spec/12, The pages). */
export const TAB_SEARCH = "tab";

/** The search keys the hub keeps its view under, so Back from a card it opened comes back to it: `/schedule?tab=Teams&team=T1`. */
export const HUB_SEARCH = { tab: TAB_SEARCH, stage: "stage", fixturesWeek: "fixtures", resultsWeek: "results", team: "team" } as const;

/** The search keys Stats keeps its view under, so a reload, Back or a pasted link opens it again: `/stats?role=mid&team=T1&figures=Per+game` (spec/12, The pages). */
export const STATS_SEARCH = {
  tab: TAB_SEARCH,
  figures: "figures",
  role: "role",
  team: "team",
  maxPrice: "max",
  span: "span",
  search: "find",
  sort: "sort",
  page: "page",
} as const;

/** The search keys Transfers keeps its list's filters under, beside `sell` and `buy`: `/transfers?sell=coach&role=all&find=ke` (spec/12, The pages). */
export const TRANSFERS_SEARCH = { role: "role", team: "team", search: "find", sort: "sort" } as const;

/** The search key Compare keeps its second player under: `/compare/faker?with=zeus` (spec/12, The pages). */
export const COMPARE_WITH_SEARCH = "with";

/** The search key Pick Team opens with a player already tapped under: `/pick-team?swap=faker`. */
export const SWAP_SEARCH = "swap";

/** Pick Team with a player tapped and those he can swap with lit, as the player card's Swap with bench opens it (spec/12). */
export const pickTeamSwapping = (id: string) => `${PATHS.pickTeam}?${SWAP_SEARCH}=${encodeURIComponent(id)}`;

/** The search key Pick Team opens with a player made Captain, unsaved, under: `/pick-team?captain=faker`. */
export const CAPTAIN_SEARCH = "captain";

/** Pick Team with a starter made Captain in the draft, as the player card's Make Captain opens it (spec/04). */
export const pickTeamCaptaining = (id: string) => `${PATHS.pickTeam}?${CAPTAIN_SEARCH}=${encodeURIComponent(id)}`;

/** A league's page. */
export const leagueGo = (id: string): Go => ({ to: PATHS.league, params: { leagueId: id } });

/** The search key a private league's link names its league under, by its address: `/leagues/join/GANK-4TQ1?league=…`. */
export const JOINING_SEARCH = "league";

/** A private league's link, as Copy link gives it: it fills in the code, never joins (spec/08). With the `league`'s own
 *  address, it also says whose it is to a visitor with no team yet. */
export const leagueJoinGo = (code: string, league?: string): Go => ({ to: PATHS.leagueJoin, params: { code }, ...(league !== undefined && { search: { [JOINING_SEARCH]: league } }) });

/** Compare with no player: it goes to Stats (spec/12, Compare). */
export const BARE_COMPARE = "/compare";

/** Compare, its first player the one whose card opened it. */
export const compareGo = (id: string): Go => ({ to: PATHS.compare, params: { playerId: id } });

/** A series' page. */
export const seriesGo = (id: string): Go => ({ to: PATHS.series, params: { seriesId: id } });

/** Help at one rule or guide page: `/help#prices`. */
export const helpGo = (id?: string): Go => ({ to: PATHS.help, hash: id });

/** `/help#rules`: Help's Rules tab, its first rule open. */
export const RULES_HASH = "rules";
/** Help's Rules tab, as the top bar's `Rules` opens it. */
export const rulesGo: Go = helpGo(RULES_HASH);

/** The rule on prices, which Price changes' How prices move › opens (spec/12, Help). */
export const PRICES_RULE = "prices";

/** The rule on the Captain, his rounding and examples with it, which Points' `Captain ›` opens. */
export const CAPTAIN_RULE = "captain";

/** The rule on buffs, which each buff's box on Transfers opens. */
export const BUFFS_RULE = "buffs";

/** The rule on ranks, every tier with its cut-offs, which a tier's name opens wherever Overall stands. */
export const RANKS_RULE = "ranks";

/** The rule on ties, which a private league with two teams on one total links to. */
export const TIES_RULE = "ties";

/** A manager's profile. */
export const profileGo = (id: string): Go => ({ to: PATHS.profile, params: { managerId: id } });

/** The search key a profile opens its Points tab on a week under: `/manager/kim-minji?week=3`. */
export const PROFILE_WEEK_SEARCH = "week";

/** A manager's team for one week, his profile's Points on it, as FPL's Highest opens (Craig, 8 Dec 2026). */
export const managerWeekGo = (id: string, week: number): Go => ({ ...profileGo(id), search: { [PROFILE_WEEK_SEARCH]: week } });
