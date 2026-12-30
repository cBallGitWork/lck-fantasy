// Why sign-up is shut once every stored deadline has passed (#1224): the front door's line and Save team's refusal both
// read it here, so a refused save says what the page says (#1333).
import type { Doc } from "../_generated/dataModel";
import { stagesToLoad } from "../gameweeks/gameweek";
import { isLastSplit } from "../leagues/seasonFinishes";

/** `weeks` while the season has weeks still to store, a split or a stage of one, so it opens again for those, and
 *  `season` once its last split's are all stored and passed, or before it is stored. */
export type SignUpShut = "weeks" | "season";

/** Save team's refusal for each: weeks still to add, or the season over. */
export const SHUT_RULE = { weeks: "weeksToCome", season: "seasonOver" } as const satisfies Record<SignUpShut, string>;

/** Why sign-up is shut for `season`, whose stored `gameweeks` have all passed. */
export function whyShut(competition: Doc<"competitions">, season: Doc<"seasons">, gameweeks: Doc<"gameweeks">[]): SignUpShut {
  const last = gameweeks.at(-1);
  const toCome = last === undefined || !isLastSplit(competition, season, last.split) || stagesToLoad(season, gameweeks, last).length > 0;
  return toCome ? "weeks" : "season";
}
