// A page error stored as an admin alert, cut short and capped an hour (#620).
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork } from "../test.setup";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { MAX_ERROR_LENGTH, MAX_PAGE_LENGTH, PAGE_ERRORS_PER_HOUR } from "./pageErrors";

const T0 = Date.UTC(2027, 0, 15, 3);
const report = api.admin.pageErrors.reportPageError;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  // Tests never reach the network: the day's first alert books an email, which would fail here.
  vi.stubGlobal("fetch", noNetwork);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const stored = (t: ReturnType<typeof convexTest>) => t.run((ctx) => ctx.db.query("alerts").collect());

test("a page error is an open admin alert naming its page", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(report, { page: "/points", error: "TypeError: x is undefined" });
  expect(await stored(t)).toMatchObject([{ at: T0, kind: "pageError", message: "TypeError: x is undefined", names: ["/points"] }]);
  expect((await stored(t))[0]!.closedAt).toBeUndefined();
});

test("a page error is dated in UTC, not a league's zone (#1018)", async () => {
  const t = convexTest(schema, modules);
  // 23:30 UTC on 15 Jan is already the 16th in Seoul: its day ends at midnight UTC.
  vi.setSystemTime(Date.UTC(2027, 0, 15, 23, 30));
  await t.mutation(report, { page: "/lec/points", error: "TypeError: x is undefined" });
  expect((await stored(t))[0]!.matchDayEnd).toBe(Date.UTC(2027, 0, 16));
});

test("a long error and page are cut short", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(report, { page: "/p".repeat(MAX_PAGE_LENGTH), error: "e".repeat(MAX_ERROR_LENGTH * 2) });
  const [row] = await stored(t);
  expect(row!.message).toHaveLength(MAX_ERROR_LENGTH);
  expect(row!.message.endsWith("…")).toBe(true);
  expect(row!.names[0]).toHaveLength(MAX_PAGE_LENGTH);
});

test("the same error on the same page is stored once an hour", async () => {
  const t = convexTest(schema, modules);
  const error = { page: "/points", error: "TypeError: x is undefined" };
  await t.mutation(report, error);
  await t.mutation(report, error);
  await t.mutation(report, { ...error, page: "/transfers" });
  expect(await stored(t)).toHaveLength(2);
  vi.setSystemTime(T0 + MS_PER_HOUR + MS_PER_MINUTE);
  await t.mutation(report, error);
  expect(await stored(t)).toHaveLength(3);
});

test(`past ${PAGE_ERRORS_PER_HOUR} an hour, page errors are dropped until the hour moves on`, async () => {
  const t = convexTest(schema, modules);
  for (let i = 0; i <= PAGE_ERRORS_PER_HOUR; i++) await t.mutation(report, { page: "/points", error: `Error ${i}` });
  expect(await stored(t)).toHaveLength(PAGE_ERRORS_PER_HOUR);
  vi.setSystemTime(T0 + MS_PER_HOUR + MS_PER_MINUTE);
  await t.mutation(report, { page: "/points", error: "Error later" });
  expect(await stored(t)).toHaveLength(PAGE_ERRORS_PER_HOUR + 1);
});
