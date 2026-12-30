import { describe, expect, test } from "vitest";
import { atOwnLength, listsSeries, pageScore } from "./sameSeries";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "./time";

describe("atOwnLength (#1267)", () => {
  const sunday = Date.UTC(2027, 1, 21, 17);
  const stored = { teams: ["KC", "G2"], startedAt: sunday + 15 * MS_PER_MINUTE, endedAt: sunday + 3 * MS_PER_HOUR, score: [2, 1] };
  const own = { teams: ["G2", "KC"], startedAt: sunday, bestOf: 3 };
  const bestOf5 = { teams: ["KC", "G2"], startedAt: sunday + 6 * MS_PER_DAY + 22 * MS_PER_HOUR, bestOf: 5 };

  test("a 2-1 or 2-0 over on its own best of 3 lists no best of 5 of the pair days later", () => {
    for (const score of [[2, 1], [0, 2]]) {
      const one = { ...stored, score };
      expect(listsSeries(one, bestOf5)).toBe(true);
      expect(listsSeries(one, atOwnLength([own, bestOf5], one, bestOf5))).toBe(false);
    }
  });

  test("a 1-0 cut short on its own still lists a later one; with no own listing, the later's length stands (#1171)", () => {
    const halted = { ...stored, score: [1, 0] };
    expect(listsSeries(halted, atOwnLength([own, bestOf5], halted, bestOf5))).toBe(true);
    expect(atOwnLength([bestOf5], stored, bestOf5)).toBe(bestOf5);
  });
});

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
