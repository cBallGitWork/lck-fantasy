// Save team's answer from the server (convex/signIn/store.ts's saveNewTeam): saved, or the line saying
// why not. Nothing fails silently: a refusal says its rule, any other failure is logged and said.
import { overBudgetBy } from "../../../convex/signIn/signUp";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import type { SaveRefusal } from "../../../convex/signIn/store";
import type { Refusal } from "../../server/week";
import { formatWon, momentIn, ownOf, savedOrRefused as orRefused, type SaveOutcome } from "../../parts";
import { savesTill } from "../pick-team/words";
import { CHECK_SQUAD, NEW_TEAM_REFUSED, notSavedTill, overAtToday, SAVE_FAILED, SAVE_REFUSED, tryAgainAt } from "./words";

/** What a refusal says; `zone` is the manager's, for when to try again. */
export function refusedLine(refusal: SaveRefusal | WriteRefusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return tryAgainAt(momentIn(refusal.retryAt, zone));
  if (refusal.rule === "transfersLocked") return notSavedTill(momentIn(refusal.opensAt, zone, { date: true, dayName: false }));
  if (refusal.rule === "signUp") {
    const over = overBudgetBy(refusal.problems);
    if (over !== null) return overAtToday(formatWon(over));
  }
  return SAVE_REFUSED[refusal.rule];
}

/** Runs Save team: saved, or the line saying why not. */
export const savedOrRefused = (run: () => Promise<unknown>, zone: string): Promise<SaveOutcome> =>
  orRefused(run, (refusal: SaveRefusal | WriteRefusal) => refusedLine(refusal, zone), SAVE_FAILED);

/** What a refusal of a new split's team says (convex/squads/splitBreakStore.ts). */
export function newTeamRefusedLine(refusal: Refusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return savesTill(momentIn(refusal.retryAt, zone));
  if (refusal.rule === "overBudget") return overAtToday(formatWon(-refusal.bank));
  if (refusal.rule === "transfersLocked") return notSavedTill(momentIn(refusal.opensAt, zone, { date: true, dayName: false }));
  return ownOf<string>(NEW_TEAM_REFUSED, refusal.rule) ?? CHECK_SQUAD;
}

/** Runs Save team for a new split: saved, or the line saying why not. */
export const newTeamOrRefused = (run: () => Promise<unknown>, zone: string): Promise<SaveOutcome> => orRefused(run, (refusal: Refusal) => newTeamRefusedLine(refusal, zone), SAVE_FAILED);
