// Stats' words, named once. Every word a player reads on this screen lives here.

import { HEADS, SCORING_LINE } from "../../parts";
import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  title: SCREEN_NAME.stats,
  hangul: "통계",
  priceChanges: SCREEN_NAME.priceChanges,
  /** The tabs' name, for a reader. */
  tabsLabel: "Players or coaches",
  all: "All",
  role: HEADS.role,
  team: "Team",
  maxPrice: "Max price",
  /** Max price's choice for no limit. */
  anyPrice: "Any",
  span: "Weeks",
  season: HEADS.season,
  /** The Totals and Per game toggle's name, for a reader. */
  figuresLabel: "Totals or per game",
  player: HEADS.player,
  coach: "Coach",
  price: HEADS.price,
  form: HEADS.form,
  owned: HEADS.owned,
  pts: HEADS.pts,
  games: HEADS.games,
  series: HEADS.series,
  pageBefore: "Previous page",
  pageAfter: "Next page",
} as const;

/** The tabs, by the id the page's address keeps (`STATS_SEARCH`). */
export const TABS = ["Players", "Coaches"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof TABS)[number], string> = {
  Players: "Players",
  Coaches: "Coaches",
};

/** The toggle's two ways to show a count. */
export const FIGURES = ["Totals", "Per game"] as const;

/** Each line's column head, by its key in a row's `lines`. */
export const LINE_HEADS = {
  kills: "K",
  deaths: "D",
  assists: "A",
  gd15: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  firstBlood: SCORING_LINE.firstBlood,
  deathless: SCORING_LINE.deathless,
  quadra: "Quadra+",
  steals: SCORING_LINE.steals,
  firstTower: SCORING_LINE.firstTower,
  drakes: SCORING_LINE.drakes,
  barons: SCORING_LINE.barons,
  elders: SCORING_LINE.elders,
  quickWins: "Quick wins",
} as const;

/** `No players`, `No coaches`: in place of the table when the filters match no one. */
export const noneFound = (who: "player" | "coach") => (who === "player" ? "No players" : "No coaches");

/** `Find a player`, `Find a coach`: the search's hint and its name for a reader. */
export const findA = (who: "player" | "coach") => `Find a ${who}`;

/** `Page 3`: a page key's name, for a reader. */
export const pageName = (n: number) => `Page ${n}`;

/** `1–20 of 104`: the rows on this page, of all the list holds. */
export const rowsOf = (first: number, last: number, total: number) => `${first}–${last} of ${total}`;
