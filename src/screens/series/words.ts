// The Series page's words, named once. Every word a player reads on this screen lives here.

import { HEADS } from "../../parts";
import { REGION } from "../../../shared/region";
import type { CoachEvent, PlayerEvent } from "./types";

export const WORDS = {
  /** The way back to the region's hub, above the scorebug: `‹ LCK`. */
  backToHub: `‹ ${REGION.name}`,
  /** By the Live and Not final tags: what isn't scored until the series is final. */
  liveNote: "Solo kills and steals count once final",
  watch: "Watch",
  vod: "VOD",
  /** The crown before a game's Player of the Game, for a reader. */
  pog: "Player of the Game",
  /** The two tabs (approved/series/, Tabs): Events opens first. */
  events: "Events",
  stats: "Player stats",
  /** The tabs' name, for a reader. */
  tabs: "Series",
  /** The column at the spine: a player's points for the series. */
  series: "Series",
  /** Under a sub's name. */
  sub: "Sub",
  /** The marks before a K/D/A figure, for a reader. */
  kills: "Kills",
  deaths: "Deaths",
  assists: "Assists",
  /** The spine's role column and a game column's head, for a reader. */
  role: HEADS.role,
  /** The line at the meta row's right: `You 31 · Average 24`, your points from the series and the average manager's. */
  you: "You",
  average: HEADS.average,
  noSuchSeries: "No such series",
  /** The way on from a missing series: `LCK hub`. */
  hub: `${REGION.name} hub`,
} as const;

/** Each Events row's word, under its mark (spec/12, Series page). */
export const EVENT_WORD: Record<PlayerEvent | CoachEvent, string> = {
  firstBlood: "First blood",
  solo: "Solo kills",
  steal: "Steals",
  quadra: "Quadras",
  penta: "Pentas",
  gold: "Gold lead at 15",
  deathless: "Deathless",
  firstTower: "First tower",
  drakes: "Most drakes",
  barons: "Most barons",
  elders: "Most elders",
  quickWin: "Quick win",
};

/** A game's name on its line and over its column: `Game 1`. */
export const gameName = (n: number) => `Game ${n}`;

/** Who won a game: `T1 won`. */
export const wonBy = (code: string) => `${code} won`;

/** A count after a name when over one: `(2)`. */
export const timesEarned = (n: number) => `(${n})`;
