// The coach card's words, named once. Every word a player reads on this screen lives here.
import { count, DOT, HEADS } from "../../parts";

/** The card's tabs, in their order; each is also the tab's key. Roster replaces the player card's Champions (spec/12). */
export const TABS = ["This week", "Fixtures", "History", "Roster"] as const;

export const WORDS = {
  /** The tab list's name, for a reader. */
  card: "Coach card",
  /** An address naming no coach: `/coach/nobody`, with Stats › under it. */
  noSuchCoach: "No such coach",
  compare: "Compare",
  transferOut: "Sell",
  season: HEADS.season,
  price: "price",
  fixtures: "Fixtures",
  roster: "Roster",
  pastSeasons: "Past seasons",
  week: "Week",
  series: HEADS.series,
  games: "Games",
  /** History: his price that week, on the week's first row. */
  weekPrice: "Week price",
  pts: HEADS.pts,
  /** History: the week's points, on the week's first row. */
  weekPts: "Week pts",
  perGame: "Per game",
  total: HEADS.total,
  role: HEADS.role,
  player: HEADS.player,
  /** Roster: a player's price now. */
  rosterPrice: HEADS.price,
  /** Roster: a player's season points. */
  seasonPts: "Season pts",
  owned: HEADS.owned,
  seriesWon: "Series win",
  seriesLost: "Series loss",
} as const;

/** What a tab shows when this opening has no data for it, so the panel is never blank. */
export const EMPTY_TAB = {
  "This week": "No series yet",
  Fixtures: "No fixtures left",
  History: "No history yet",
  Roster: "No roster yet",
} as const satisfies Record<(typeof TABS)[number], string>;

/** `Coach kkOma`: the card's name, for a reader. */
export const cardTitle = (name: string) => `Coach ${name}`;

/** `10 coaches`: what his season's place is among. */
export const coachesOf = (n: number) => `${n} coaches`;

/** `Season · 1st of 10 coaches`: under the season's points. */
export const seasonPlace = (place: string) => `${WORDS.season}${DOT}${place}`;

/** `form · 1st`, `owned · 2nd`: after the figure in the meta line. */
export const formPlace = (place: string) => `form${DOT}${place}`;
export const ownedPlace = (place: string) => `owned${DOT}${place}`;

/** `+310 / −95 transfers this week`: the week's transfers in and out. */
export const transfersThisWeek = (inOut: string) => `${inOut} transfers this week`;

/** `15 games`, `1 game`: beside the Season panel's head. */
export const gamesCount = (n: number) => `${count(n)} ${n === 1 ? "game" : "games"}`;

/** `Series · +3 if won, −1 if lost`: the series line while it is live. */
export const seriesIfs = (won: string, lost: string) => `${WORDS.series}${DOT}${won} if won, ${lost} if lost`;

/** `T1, scored by Flol`: beside Past seasons. */
export const scoredBy = (team: string) => `${team}, scored by Flol`;
