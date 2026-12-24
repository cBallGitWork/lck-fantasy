// The coach card's words, named once. Every word a player reads on this screen lives here.
import { CARD_WORDS, DOT, HEADS, plural, SCORING_LINE } from "../../parts";

/** The card's tabs, by id, in their order. Roster replaces the player card's Champions (spec/12). */
export const TABS = ["This week", "Fixtures", "History", "Roster"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof TABS)[number], string> = {
  "This week": "This week",
  Fixtures: "Fixtures",
  History: "History",
  Roster: "Roster",
};

export const WORDS = {
  /** The tab list's name, for a reader. */
  card: "Coach card",
  /** An address naming no coach: `/coach/nobody`, with Stats › under it. */
  noSuchCoach: "No such coach",
  compare: CARD_WORDS.compare,
  transferOut: CARD_WORDS.transferOut,
  season: HEADS.season,
  price: CARD_WORDS.price,
  fixtures: CARD_WORDS.fixtures,
  roster: "Roster",
  pastSeasons: HEADS.pastSeasons,
  week: HEADS.week,
  series: HEADS.series,
  games: HEADS.games,
  /** History: his price that week, on the week's first row. */
  weekPrice: CARD_WORDS.weekPrice,
  pts: HEADS.pts,
  /** History: the week's points, on the week's first row. */
  weekPts: CARD_WORDS.weekPts,
  perGame: HEADS.perGame,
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

/** Each game line in the Season panel, by its key in the server's counts (spec/05); the series lines follow. */
export const LINE_NAMES: Record<string, string> = {
  firstTower: SCORING_LINE.firstTower,
  drakes: SCORING_LINE.drakes,
  barons: SCORING_LINE.barons,
  elders: SCORING_LINE.elders,
  quickWins: "Quick win",
};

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

/** The season's place, form's and owned's, and the week's transfers, as both cards say them. */
export const { seasonPlace, formPlace, ownedPlace, transfersThisWeek } = CARD_WORDS;

/** `15 games`, `1 game`: beside the Season panel's head. */
export const gamesCount = (n: number) => plural(n, "game");

/** `Series · +3 if won, −1 if lost`: the series line while it is live. */
export const seriesIfs = (won: string, lost: string) => `${WORDS.series}${DOT}${won} if won, ${lost} if lost`;

/** `T1, scored by Flol`: beside Past seasons. */
export const scoredBy = (team: string) => `${team}, scored by Flol`;
