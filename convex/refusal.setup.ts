// Tests' reading of a refusal (convex/refusal.ts): the call throws a `ConvexError` whose data is the
// rule. Its name's two dots keep it out of the deployment.
import { ConvexError, type Value } from "convex/values";
import { expect } from "vitest";

/** The rule `call` was refused with; fails the test if it threw anything else, or nothing. */
export async function refusal<R extends Value = Value>(call: Promise<unknown> | (() => unknown)): Promise<R> {
  const run = typeof call === "function" ? Promise.resolve().then(call) : call;
  const error = await run.then(() => null, (e: unknown) => e);
  expect(error).toBeInstanceOf(ConvexError);
  return (error as ConvexError<R>).data;
}
