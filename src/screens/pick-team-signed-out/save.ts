// Save team's answer from the server (convex/signIn/store.ts's saveNewTeam): saved, or the line saying
// why not. Nothing fails silently: a refusal says its rule, any other failure is logged and said.
import { overBudgetBy } from "../../../convex/signIn/signUp";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import type { SaveRefusal } from "../../../convex/signIn/store";
import { formatWon, momentIn, savedOrRefused as orRefused, type SaveOutcome } from "../../parts";
import { overAtToday, SAVE_FAILED, SAVE_REFUSED, tryAgainAt } from "./words";

/** What a refusal says; `zone` is the manager's, for when to try again. */
export function refusedLine(refusal: SaveRefusal | WriteRefusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return tryAgainAt(momentIn(refusal.retryAt, zone));
  if (refusal.rule === "signUp") {
    const over = overBudgetBy(refusal.problems);
    if (over !== null) return overAtToday(formatWon(over));
  }
  return SAVE_REFUSED[refusal.rule];
}

/** Runs Save team: saved, or the line saying why not. */
export const savedOrRefused = (run: () => Promise<unknown>, zone: string): Promise<SaveOutcome> =>
  orRefused(run, (refusal: SaveRefusal | WriteRefusal) => refusedLine(refusal, zone), SAVE_FAILED);
