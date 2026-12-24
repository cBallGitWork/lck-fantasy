// Perfect game's words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS } from "../../parts";
import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  title: SCREEN_NAME.perfectGame,
  hangul: "퍼펙트 게임",
  /** The head's figures: every manager's average, the week's highest, and your own. */
  average: HEADS.average,
  highest: HEADS.highest,
  yours: "Your points",
  view: HEADS.view,
  /** A week in the address with no perfect game: `/perfect-game/9`. */
  noWeek: "No perfect game for this week",
} as const;

/** `Week 3 series`: the side column's series section. */
export { weekSeries } from "../../parts";

/** `T1 · Mid`: a tapped starter's team and role. */
export const teamRole = (team: string, role: string) => `${team}${DOT}${role}`;

/** A game in a tapped starter's series: `Azir · W`. */
export const championLine = (champion: string, outcome: string) => `${champion}${DOT}${outcome}`;
