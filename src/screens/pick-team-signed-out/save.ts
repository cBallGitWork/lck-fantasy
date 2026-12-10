// Save team's answer from the server (convex/signIn/store.ts's saveNewTeam): saved, or the line saying
// why not. Nothing fails silently: a refusal says its rule, any other failure is logged and said.
import { ConvexError } from "convex/values";
import { overBudgetBy } from "../../../convex/signIn/signUp";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import type { SaveRefusal } from "../../../convex/signIn/store";
import { formatWon, momentIn } from "../../parts";
import { overAtToday, SAVE_FAILED, SAVE_REFUSED, tryAgainAt } from "./words";

export type SaveOutcome = { saved: true } | { refused: string };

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
export async function savedOrRefused(run: () => Promise<unknown>, zone: string): Promise<SaveOutcome> {
  try {
    await run();
    return { saved: true };
  } catch (error) {
    if (error instanceof ConvexError) return { refused: refusedLine(error.data as SaveRefusal | WriteRefusal, zone) };
    console.error("Save team failed:", error);
    return { refused: SAVE_FAILED };
  }
}
