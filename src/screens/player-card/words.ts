// The player card's words, named once. Every word a player reads on this screen lives here.

import { CARD_EMPTY_TAB, CARD_WORDS, HEADS, pointsOf, SCORING_LINE } from "../../parts";

/** The card's tabs, by id, in their order. */
export const TABS = ["This week", "Fixtures", "History", "Champions"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof TABS)[number], string> = {
  "This week": "This week",
  Fixtures: "Fixtures",
  History: "History",
  Champions: "Champions",
};

export const WORDS = {
  /** The tab list's name, for a reader. */
  card: "Player card",
  /** An address naming no player: `/player/nobody`, with Stats › under it. */
  noSuchPlayer: "No such player",
  /** `Swap with bench`; on a phone, `Swap` alone. */
  swap: "Swap",
  swapWide: " with bench",
  transferOut: CARD_WORDS.transferOut,
  /** A player not in your nine, on a card opened from any page but Pick Team and Points. */
  transferIn: "Buy",
  champions: "Champions",
  champion: "Champion",
  games: HEADS.games,
  record: "W–L",
  average: "Avg pts",
} as const;

/** What a tab shows with nothing in it yet, so the panel is never blank. */
export const EMPTY_TAB = { ...CARD_EMPTY_TAB, Champions: "No champions yet" } as const satisfies Record<(typeof TABS)[number], string>;

/** Each scoring line in the Season's lines, by its key in the server's counts (spec/05), in the picture's order. */
export const LINE_NAMES: Record<string, string> = {
  kills: "Kills",
  assists: "Assists",
  deaths: "Deaths",
  gd15: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  firstBlood: SCORING_LINE.firstBlood,
  deathless: SCORING_LINE.deathless,
  quadra: "Quadra+",
  steals: SCORING_LINE.steals,
};

/** `Captain 17 ×1.5 =`: his points before the Captain and the multiplier, before the week's total, the rounding done (spec/05; Craig, 8 Dec 2026). */
export const captainSum = (raw: number, multiplier: number) => `Captain ${pointsOf(raw)} ×${multiplier} =`;
