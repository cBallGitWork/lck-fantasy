// The Series page's words, named once. Every word a player reads on this screen lives here.

import { HEADS, SCORING_LINE } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { REGION } from "../../../shared/region";

/** The page's two tabs, by id, Events first (spec/12, Series page). */
export const TABS = ["Events", "Player stats"] as const;
export type SeriesTab = (typeof TABS)[number];

export const WORDS = {
  /** The way back to the region's hub, above the scorebug, named as the top bar names it: `‹ Schedule` (UI-189). */
  backToHub: `‹ ${SCREEN_NAME.hub}`,
  /** By the Live and Not final tags: what isn't scored until the series is final. */
  liveNote: "Solo kills and steals count once final",
  watch: "Watch",
  vod: "VOD",
  /** The page's two tabs (`TABS`). */
  events: "Events",
  playerStats: "Player stats",
  /** The tabs, for a reader. */
  tabs: HEADS.series,
  /** Each K/D/A figure's mark, for a reader. */
  kills: "Kills",
  deaths: "Deaths",
  assists: "Assists",
  /** Over each side's series totals. */
  series: HEADS.series,
  /** Under a sub's name. */
  sub: "Sub",
  /** The line at the meta row's right: `You 31 · Average 24`, your points from the series and the average manager's. */
  you: "You",
  average: HEADS.average,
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

/** `Game 1`: a game line's and a game column's head. */
export const gameName = (n: number) => `Game ${n}`;

/** `T1 won`: a game line's winner. */
export const wonBy = (code: string) => `${code} won`;

/** `Faker (2)`: a name on an event he earned more than once. */
export const countOf = (count: number) => `(${count})`;
