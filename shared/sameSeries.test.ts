import { describe, expect, test } from "vitest";
import { pageScore } from "./sameSeries";

describe("pageScore", () => {
  test("a series the page has over gives its score, in the page's order", () => {
    expect(pageScore({ wins: [1, 2], over: true, bestOf: 3 })).toEqual([1, 2]);
    expect(pageScore({ wins: [2, 0], over: true })).toEqual([2, 0]);
  });

  test("one still going on, or level in games, gives none (#1152)", () => {
    expect(pageScore({ wins: [2, 0], over: false, bestOf: 3 })).toBeNull();
    expect(pageScore({ wins: [1, 1], over: true, bestOf: 3 })).toBeNull();
  });

  test("one stopped on hours short of a win at its length gives none: 1-0 in a best of 3, 2-1 in a best of 5 (#1194)", () => {
    expect(pageScore({ wins: [1, 0], over: true, bestOf: 3 })).toBeNull();
    expect(pageScore({ wins: [2, 1], over: true, bestOf: 5 })).toBeNull();
  });
});
