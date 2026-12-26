// @vitest-environment node
import { ConvexReactClient } from "convex/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import { convexClient } from "./app";
import { KEPT_FOR_MS } from "./keepingClient";

/** Who is listening to the server's answer now, on Convex's own client under ours. */
let listening = 0;

beforeEach(() => {
  vi.useFakeTimers();
  listening = 0;
  vi.spyOn(ConvexReactClient.prototype, "watchQuery").mockImplementation(() => ({
    onUpdate: () => {
      listening += 1;
      return () => void (listening -= 1);
    },
    localQueryResult: () => (listening > 0 ? "the answer" : undefined),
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
