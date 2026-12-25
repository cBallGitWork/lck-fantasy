// The coach card's words, named once. Every word a player reads on this screen lives here.
import { CARD_WORDS, HEADS } from "../../parts";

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
  transferOut: CARD_WORDS.transferOut,
  roster: "Roster",
  player: HEADS.player,
  price: HEADS.price,
  owned: HEADS.owned,
  pts: HEADS.pts,
  /** This week: the heads over a series' games. */
  game: "Game",
  scored: "Scored",
  /** This week: a series' own row, after its games. */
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

/** `10 coaches`: who his season's place is among. */
export const coachesOf = (n: number) => `${n} coaches`;

/** `+3 if won, −1 if lost`: the series' own row while it is live. */
export const seriesIfs = (won: string, lost: string) => `${won} if won, ${lost} if lost`;
