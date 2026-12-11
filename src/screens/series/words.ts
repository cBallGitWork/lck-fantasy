// The Series page's words, named once. Every word a player reads on this screen lives here.

import { HEADS } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { REGION } from "../../../shared/region";

export const WORDS = {
  /** The way back to the region's hub, above the scorebug, named as the top bar names it: `‹ Schedule` (UI-189). */
  backToHub: `‹ ${SCREEN_NAME.hub}`,
  /** By the Live and Not final tags: what isn't scored until the series is final. */
  liveNote: "Solo kills and steals count once final",
  watch: "Watch",
  vod: "VOD",
  /** The page's two tabs, Events first (spec/12, Series page). */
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
  rootForHint: "Your stake minus his EO. Plus: cheer him on. Minus: he helps the field more than you.",
  noSuchSeries: "No such series",
  /** The way on from a missing series: `LCK hub`. */
  hub: `${REGION.name} hub`,
} as const;

/** Events' rows, in the picture's order: the players' events, then the coach's lines. */
export const EVENT = {
  firstBlood: "First blood",
  solo: "Solo kills",
  steal: "Steals",
  quadra: "Quadras",
  penta: "Pentas",
  gold: "Gold lead at 15",
  deathless: "Deathless",
  firstTower: "First tower",
  drakes: "Most drakes",
  baron: "Most barons",
  elders: "Most elders",
  quickWin: "Quick win",
} as const;

/** `EO 40%`: a player's effective ownership for the week, under his name. */
export const eoOf = (pct: string) => `EO ${pct}`;

/** `Game 1`: a game line's and a game column's head. */
export const gameName = (n: number) => `Game ${n}`;

/** `T1 won`: a game line's winner. */
export const wonBy = (code: string) => `${code} won`;

/** `Faker (2)`: a name on an event he earned in more than one game. */
export const countOf = (count: number) => `(${count})`;
