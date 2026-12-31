// @vitest-environment node
import { ConvexReactClient } from "convex/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import { convexClient } from "./app";
import { KEPT_FOR_MS, type KeepingClient } from "./keepingClient";

/** Who is listening to the server's answer now, on Convex's own client under ours. */
let listening = 0;
/** What the server's answer is once it is here. */
let answer: () => unknown = () => "the answer";

beforeEach(() => {
  vi.useFakeTimers();
  listening = 0;
  answer = () => "the answer";
  vi.spyOn(ConvexReactClient.prototype, "watchQuery").mockImplementation(() => ({
    onUpdate: () => {
      listening += 1;
      return () => void (listening -= 1);
    },
    localQueryResult: () => (listening > 0 ? answer() : undefined),
    journal: () => undefined,
  }) as never);
  vi.spyOn(ConvexReactClient.prototype, "clearAuth").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const client = () => convexClient("https://example.convex.cloud")!;
const open = (on: ReturnType<typeof client>) => on.watchQuery(api.squads.weekStore.myWeek, REGION_SEASON);

test("a page left and opened again within five minutes has its answer at once; after them it is dropped", () => {
  const on = client();
  open(on).onUpdate(() => {})();
  expect(open(on).localQueryResult()).toBe("the answer");
  vi.advanceTimersByTime(KEPT_FOR_MS - 1);
  expect(open(on).localQueryResult()).toBe("the answer");
  vi.advanceTimersByTime(1);
  expect(open(on).localQueryResult()).toBeUndefined();
});

test("a page still open keeps its own answer, whatever has run out", () => {
  const on = client();
  open(on).onUpdate(() => {})();
  open(on).onUpdate(() => {});
  vi.advanceTimersByTime(KEPT_FOR_MS);
  expect(listening).toBe(1);
});

test("signing out drops everything kept, so the next account never sees it", () => {
  const on = client();
  open(on).onUpdate(() => {})();
  on.clearAuth();
  expect(open(on).localQueryResult()).toBeUndefined();
});

/** A page read out of sight, and a read of it as the page draws. */
function ahead(on: ReturnType<typeof client>) {
  const reads = (on as KeepingClient).ahead(() => {});
  return { reads, draw: () => reads.client.watchQuery(api.squads.weekStore.myWeek, REGION_SEASON).localQueryResult() };
}

test("a page read out of sight asks each query as it is first read, once, however often it is drawn", () => {
  const { reads, draw } = ahead(client());
  answer = () => undefined;
  expect(draw()).toBeUndefined();
  expect(reads.answered()).toBe(false);
  draw();
  draw();
  expect(listening).toBe(1);
  answer = () => "the answer";
  expect(reads.answered()).toBe(true);
  expect(draw()).toBe("the answer");
});

test("a query that fails is answered, so the page opens and says so", () => {
  const { reads, draw } = ahead(client());
  answer = () => undefined;
  draw();
  answer = () => {
    throw new Error("The query failed");
  };
  expect(reads.answered()).toBe(true);
});

test("what a page read out of sight is there as it opens, and goes as a left page's does", () => {
  const on = client();
  const { reads, draw } = ahead(on);
  draw();
  reads.stop();
  expect(open(on).localQueryResult()).toBe("the answer");
  vi.advanceTimersByTime(KEPT_FOR_MS);
  expect(listening).toBe(0);
});

test("signing out as a page is read out of sight drops its answers too, and it asks again as nobody", () => {
  const on = client();
  const { draw } = ahead(on);
  draw();
  on.clearAuth();
  expect(listening).toBe(0);
  draw();
  expect(listening).toBe(1);
});
