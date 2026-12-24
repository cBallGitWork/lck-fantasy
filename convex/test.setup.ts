/// <reference types="vite/client" />
// Every Convex module, for `convexTest(schema, modules)`: Convex functions run in memory, with no
// deployment (ARCHITECTURE.md, Libraries). Its name's two dots keep it out of the deployment.
import type { convexTest } from "convex-test";
import { TransactionMetricsTracker } from "convex-test/dist/transactionMetrics.js";
import { vi } from "vitest";
import { sum } from "../shared/sum";

export const modules = import.meta.glob(["./**/*.ts", "./_generated/*.js", "!./**/*.test.ts", "!./**/*.d.ts"]);

/** `t` signed in as `account`, as Convex Auth's identity carries it: every call reads the caller from it. */
export const signedInAs = (t: ReturnType<typeof convexTest>, account: string) => t.withIdentity({ subject: `${account}|session` });

/** The runs of a function booked and still to run, by a part of its name. */
export async function pendingJobs(t: ReturnType<typeof convexTest>, name: string) {
  const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  return jobs.filter((job) => job.name.includes(name) && job.state.kind === "pending");
}

/** The bytes of every document read while `run` runs, as convex-test counts them for Convex's limits:
 *  what a call costs of the plan's database allowance (#785). */
export async function bytesReadBy(run: () => Promise<unknown>): Promise<number> {
  const reads = vi.spyOn(TransactionMetricsTracker.prototype, "trackRead");
  try {
    await run();
    return sum(reads.mock.calls.map(([bytes]) => bytes));
  } finally {
    reads.mockRestore();
  }
}

/** A web call refused, for a test's `fetch`: tests never reach the network. */
export const noNetwork = () => Promise.reject(new Error("No network in tests."));
