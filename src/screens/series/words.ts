// The Series page's words, named once. Every word a player reads on this screen lives here.

import { COUNTED_PER_SERIES } from "../../fixtures/competition";
import { DOT, HEADS, SCORING_LINE, weekName } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { REGION } from "../../../shared/region";

/** The page's two tabs, by id, Player stats first (spec/12, Series page). */
export const TABS = ["Player stats", "Events"] as const;
export type SeriesTab = (typeof TABS)[number];

export const WORDS = {
  /** The way back to the region's hub, top left of the head, named as the top bar names it: `‹ Schedule` (UI-189). */
  backToHub: `‹ ${SCREEN_NAME.hub}`,
  watch: "Watch",
  vod: "VOD",
  /** The page's two tabs (`TABS`). */
  events: "Events",
  playerStats: "Player stats",
  /** The tabs, for a reader. */
  tabs: HEADS.series,
  /** Over each game's kills, deaths and assists, written `5/1/9`. */
  kda: "K D A",
  /** Over each side's series totals: the games that count. */
  best: `Best ${COUNTED_PER_SERIES}`,
  /** Over the coach's lines on Events, between the two coaches' names. */
  coaches: "Coaches",
  /** Under a sub's name. */
  sub: "Sub",
  /** At the end of the games' row: your points from the series, then the average manager's. */
  you: "You",
  average: HEADS.average,
  /** What a name's quiet per cent is, as its hover and for a reader. */
  eo: "Effective ownership",
  /** The hover on each root-for figure, its one explanation (Craig, 9 Dec 2026). */
  rootForHint: "Plus: his points help you. Minus: they help rivals more.",
  noSuchSeries: "No such series",
  /** The way on from a missing series: `LCK hub`. */
  hub: `${REGION.name} hub`,
} as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<SeriesTab, string> = {
  Events: WORDS.events,
  "Player stats": WORDS.playerStats,
};

/** Events' rows, in the picture's order: the players' events, then the coach's lines. */
export const EVENT = {
  firstBlood: SCORING_LINE.firstBlood,
  solo: SCORING_LINE.soloKills,
  steal: SCORING_LINE.steals,
  quadra: "Quadras",
  penta: "Pentas",
  gold: SCORING_LINE.goldLead,
  deathless: SCORING_LINE.deathless,
  firstTower: SCORING_LINE.firstTower,
  drakes: SCORING_LINE.drakes,
  baron: SCORING_LINE.barons,
  elders: SCORING_LINE.elders,
  quickWin: "Quick win",
} as const;

/** `Game 1`: a game's cell, a game column's head, a game a coach's line was earned in. */
export const gameName = (n: number) => `Game ${n}`;

/** `T1 won`: a game's winner, for a reader, where his crest is drawn. */
export const wonBy = (code: string) => `${code} won`;

/** `Faker ×2`: a name on an event he earned more than once. */
export const countOf = (count: number) => `×${count}`;

/** `Best of 3`: the series' format, over the score. */
export const bestOfGames = (games: number) => `Best of ${games}`;

/** Over the score: the format where the league listed it, its split or competition, the week: `Best of 3 · LCK Cup · Week 3`. */
export const whatLine = (format: string | undefined, competition: string, week: number) => [format, competition, weekName(week)].filter(Boolean).join(DOT);

/** The score as a reader hears it: `T1 2, DK 0`. */
export const scoreSaid = (home: string, homeWins: number, away: string, awayWins: number) => `${home} ${homeWins}, ${away} ${awayWins}`;

/** A Player stats row opens its games: `Mid games`. */
export const gamesOf = (role: string) => `${role} games`;
