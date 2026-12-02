// A call that breaks a rule is refused with the rule, never applied silently: a `ConvexError` whose
// data is the rule broken and what the page needs to say why.
import { ConvexError, type Value } from "convex/values";

/** The error a refused call throws: `throw refuse({ rule: "noName" })`. */
export const refuse = <R extends { rule: string } & Value>(refusal: R) => new ConvexError(refusal);

/** Throws the first of `problems`; nothing when there are none. */
export function refuseFirst<P extends { rule: string } & Value>(problems: readonly P[]): void {
  const [problem] = problems;
  if (problem) throw refuse(problem);
}
