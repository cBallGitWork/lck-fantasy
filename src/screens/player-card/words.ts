// The player card's words, named once. Every word a player reads on this screen lives here.

import { REGION } from "../../../shared/region";
import { CARD_WORDS, HEADS, plural, pointsOf } from "../../parts";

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
  /** The act row's name, for a reader: what you can do from the page that opened the card. */
  acts: "Actions",
  /** An address naming no player: `/player/nobody`, with Stats › under it. */
  noSuchPlayer: "No such player",
  compare: CARD_WORDS.compare,
  /** `Swap with bench`; on a phone, `Swap` alone. */
  swap: "Swap",
  swapWide: " with bench",
  transferOut: CARD_WORDS.transferOut,
  /** A player not in your nine, on a card opened from any page but Pick Team and Points. */
  transferIn: "Buy",
  season: HEADS.season,
  form: HEADS.form,
  owned: HEADS.owned,
  /** The rail's third row: the gameweek's transfers, `In 1,204`, `Out 310`. */
  transfers: "Transfers this week",
  transfersIn: "In",
  transfersOut: "Out",
  stripHeads: { past: CARD_WORDS.last3, next: CARD_WORDS.next3 },
  champions: "Champions",
  champion: "Champion",
  fixtures: CARD_WORDS.fixtures,
  week: HEADS.week,
  series: HEADS.series,
  result: "Result",
  games: HEADS.games,
  kda: "K D A",
  pts: HEADS.pts,
  perGame: HEADS.perGame,
  total: HEADS.total,
  record: "W–L",
  average: "Avg pts",
  pastSeasons: HEADS.pastSeasons,
  scoredBy: `${REGION.name}, scored by Flol`,
} as const;

/** Said once beside his season's rank: `Among 10 mids`. */
export const { among } = CARD_WORDS;

/** `15 games`, `1 game`: beside the Season panel's head. */
export const gamesCount = (n: number) => plural(n, "game");

/** `Captain 17 ×1.5 =`: his points before the Captain and the multiplier, before the week's total, the rounding done (spec/05; Craig, 8 Dec 2026). */
export const captainSum = (raw: number, multiplier: number) => `Captain ${pointsOf(raw)} ×${multiplier} =`;
