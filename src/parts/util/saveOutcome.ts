// A save on the server, as a page hears of it: saved, or the line saying why not. Nothing fails silently: a
// refusal says its rule; any other failure is logged and said.
import { ConvexError } from "convex/values";
import { ownOf } from "./ownOf";

export type SaveOutcome = { saved: true } | { refused: string };

/** Runs a save. `lineOf` words the rule the server refused by, `failed` is the line for anything else. */
export async function savedOrRefused<Refusal>(run: () => Promise<unknown>, lineOf: (refusal: Refusal) => string, failed: string): Promise<SaveOutcome> {
  try {
    await run();
    return { saved: true };
  } catch (error) {
    if (error instanceof ConvexError) return { refused: lineOf(error.data as Refusal) };
    console.error("A save failed:", error);
    return { refused: failed };
  }
}

/** A refusal's line by its rule; a rule the page has no words for is logged and reads as a failure. */
export function refusalLine(refusal: { rule: string }, lines: Readonly<Record<string, string>>, failed: string): string {
  const line = ownOf<string>(lines, refusal.rule);
  if (line === undefined) console.error("A save was refused:", refusal);
  return line ?? failed;
}
