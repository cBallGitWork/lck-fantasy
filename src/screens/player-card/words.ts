// The player card's words, named once. Every word a player reads on this screen lives here.

import { REGION } from "../../../shared/region";
import { CARD_WORDS, HEADS, plural, pointsOf, SCORING_LINE } from "../../parts";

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
  compare: CARD_WORDS.compare,
  swap: "Swap with bench",
  transferOut: CARD_WORDS.transferOut,
  /** A player not in your nine, on a card opened from any page but Pick Team and Points. */
  transferIn: "Buy",
  season: HEADS.season,
  price: CARD_WORDS.price,
  champions: "Champions",
  champion: "Champion",
  fixtures: CARD_WORDS.fixtures,
  week: HEADS.week,
  series: HEADS.series,
  games: HEADS.games,
  kda: "K / D / A",
  /** History: his price that week, on the week's first row. */
  weekPrice: CARD_WORDS.weekPrice,
  pts: HEADS.pts,
  /** History: the week's points, his own, on the week's first row. */
  weekPts: CARD_WORDS.weekPts,
  perGame: HEADS.perGame,
  total: HEADS.total,
  record: "W–L",
  average: "Avg pts",
  pastSeasons: HEADS.pastSeasons,
  scoredBy: `${REGION.name}, scored by Flol`,
} as const;

/** Each scoring line in the Season panel, by its key in the server's counts (spec/05). */
export const LINE_NAMES: Record<string, string> = {
  kills: "Kills",
  assists: "Assists",
  deaths: "Deaths",
  gd15: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  firstBlood: "First bloods",
  deathless: SCORING_LINE.deathless,
  quadra: "Quadra kills",
  steals: SCORING_LINE.steals,
};

/** The season's place, form's and owned's, and the week's transfers, as both cards say them. */
export const { seasonPlace, formPlace, ownedPlace, transfersThisWeek } = CARD_WORDS;

/** `15 games`, `1 game`: beside the Season panel's head. */
export const gamesCount = (n: number) => plural(n, "game");

/** `Captain 17 ×1.5 =`: his points before the Captain and the multiplier, before the week's total, the rounding done (spec/05; Craig, 8 Dec 2026). */
export const captainSum = (raw: number, multiplier: number) => `Captain ${pointsOf(raw)} ×${multiplier} =`;
