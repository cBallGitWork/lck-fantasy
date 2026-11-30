// The Series page's words, named once. Every word a player reads on this screen lives here.

import { REGION } from "../../../shared/region";

export const WORDS = {
  /** The way back to the region's hub, above the scorebug: `‹ LCK`. */
  backToHub: `‹ ${REGION.name}`,
  /** Between the two codes before a series starts. */
  versus: "v",
  /** By the Live and Not final tags: what isn't scored until the series is final. */
  liveNote: "Solo kills and steals score at final",
  watch: "Watch",
  vod: "VOD",
  /** Player of the Game's badge. */
  pog: "POG",
  /** The grid's role and name columns, for a reader. */
  role: "Role",
  name: "Name",
  /** The grid's last column: the player's points for the series. */
  series: "Series",
  /** The line at the meta row's right: `You 31 · Average 24`, your points from the series and the average manager's. */
  you: "You",
  average: "Average",
  noSuchSeries: "No such series",
  /** The way on from a missing series: `LCK hub`. */
  hub: `${REGION.name} hub`,
} as const;

/** `Split 1 Week 3`: the competition and week a series is in (spec/12, The Broadcast voice). */
export const weekLine = (competition: string, week: number) => `${competition} Week ${week}`;

export const dot = " · ";

/** `Mid · sub`: a sub's role. */
export const subRole = (role: string) => `${role}${dot}sub`;
