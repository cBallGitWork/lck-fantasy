// Stats' words, named once. Every word a player reads on this screen lives here.

import { HEADS, SCORING_LINE } from "../../parts";
import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  title: SCREEN_NAME.stats,
  priceChanges: SCREEN_NAME.priceChanges,
  /** The head's label over the next deadline's day and time. */
  deadline: "Deadline",
  /** The tabs' name, for a reader. */
  tabsLabel: "Players, coaches or captains",
  /** The Captains tab (spec/08): each tier's most picked Captain and most played buff. */
  captainsAndBuffs: "Captains and buffs",
  tier: "Tier",
  topCaptain: "Most captained",
  topBuff: "Top buff",
  /** Both shares, for a reader. */
  share: "Share",
  /** Before the first count, at Week 2's deadline. */
  noCaptains: "No captains yet",
  all: "All",
  role: HEADS.role,
  team: "Team",
  maxPrice: "Max price",
  /** Max price's choice for no limit. */
  anyPrice: "Any",
  span: "Span",
  /** The phone's key that sorts the list, as a column's head does on a desk. */
  sort: "Sort",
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
  /** Kills, deaths and assists as one figure in a phone's opened row: `75/15/66`. */
  kda: "K / D / A",
  /** The list's columns with no word of their own, for a reader. */
  rank: "Rank",
  lastMove: "Last move",
  /** The list's pages, for a reader. */
  pages: "Pages",
  pageBefore: "Previous page",
  pageAfter: "Next page",
} as const;

/** The tabs, by the id the page's address keeps (`STATS_SEARCH`). */
export const TABS = ["Players", "Coaches", "Captains"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof TABS)[number], string> = {
  Players: "Players",
  Coaches: "Coaches",
  Captains: "Captains",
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

/** `Form 8.7`, `33% owned`: the words a phone's row puts beside the two figures a desk's columns head. */
export const FORM_BEFORE = `${HEADS.form} `;
export const OWNED_AFTER = " owned";

/** `Show Faker's figures`, `Hide Faker's figures`: a phone row's key, for a reader. */
export const rowKey = (name: string, open: boolean) => `${open ? "Hide" : "Show"} ${name}'s figures`;

/** `Page 3`: a page key's name, for a reader. */
export const pageName = (n: number) => `Page ${n}`;

/** `1–20 of 104`: the rows on this page, of all the list holds. */
export const rowsOf = (first: number, last: number, total: number) => `${first}–${last} of ${total}`;
