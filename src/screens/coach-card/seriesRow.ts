import { NONE, signed } from "../../parts";
import type { CoachWeek, PlayedSeries } from "./types";
import { seriesIfs, WORDS } from "./words";

/** The series' own row: `Series win +3`, `Series loss −1`, once that result is in his points; while it is live or
 *  level, both; none while it is over and its result not yet in. */
export function seriesRow({ state, score, result }: PlayedSeries, { seriesWon, seriesLost }: CoachWeek): [label: string, points: string] | undefined {
  if (state === "live" || score[0] === score[1]) return [seriesIfs(signed(seriesWon), signed(seriesLost)), NONE];
  if (result === undefined) return undefined;
  return [score[0] > score[1] ? WORDS.seriesWon : WORDS.seriesLost, signed(result)];
}
