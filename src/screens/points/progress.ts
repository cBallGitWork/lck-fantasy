// The week so far, under Points' total (spec/12, Points; Craig, 9 Dec 2026, as LiveFPL counts it).
import type { PointsStarter } from "./types";

/** How many starters have played all their series, are in one live now, or have one still to play. */
export interface StartersProgress {
  played: number;
  live: number;
  toPlay: number;
}

/** A starter in a live series is live; else one with a series to come is still to play; else one
 *  with a series is played. A starter with no series this week is in none. */
export function startersProgress(starters: readonly Pick<PointsStarter, "series">[]): StartersProgress {
  const progress = { played: 0, live: 0, toPlay: 0 };
  for (const { series } of starters) {
    if (series.some((s) => s.state === "live")) progress.live++;
    else if (series.some((s) => s.state === "next")) progress.toPlay++;
    else if (series.length > 0) progress.played++;
  }
  return progress;
}
