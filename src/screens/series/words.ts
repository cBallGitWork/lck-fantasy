// The Series page's words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS } from "../../parts";
import { REGION } from "../../../shared/region";

export const WORDS = {
  /** The way back to the region's hub, above the scorebug: `‹ LCK`. */
  backToHub: `‹ ${REGION.name}`,
  /** By the Live and Not final tags: what isn't scored until the series is final. */
  liveNote: "Solo kills and steals score at final",
  watch: "Watch",
  vod: "VOD",
  /** Player of the Game's badge. */
  pog: "POG",
  /** The grid's role and name columns, for a reader. */
  role: HEADS.role,
  name: "Name",
  /** The grid's last column: the player's points for the series. */
  series: HEADS.series,
  /** The line at the meta row's right: `You 31 · Average 24`, your points from the series and the average manager's. */
  you: "You",
  average: HEADS.average,
  noSuchSeries: "No such series",
  /** The way on from a missing series: `LCK hub`. */
  hub: `${REGION.name} hub`,
} as const;

/** `Mid · sub`: a sub's role. */
export const subRole = (role: string) => `${role}${DOT}sub`;
