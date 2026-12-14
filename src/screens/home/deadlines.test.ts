// The next deadlines roll on into the next split's first once its date is known (spec/12, Home;
// Craig, 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { MS_PER_WEEK } from "../../../shared/time";
import { nextDeadlines, type Deadline } from "./deadlines";

const week = (split: number, n: number, at: number): Deadline => ({ split: `Split ${split}`, week: n, at: at * MS_PER_WEEK });

/** A 9-week Split 1, then Split 2's first three weeks. */
const SPLIT1 = Array.from({ length: 9 }, (_, i) => week(1, i + 1, i));
const SPLIT2 = [week(2, 1, 20), week(2, 2, 21), week(2, 3, 22)];

const shown = (list: Deadline[]) => list.map((d) => `${d.split.slice(-1)}/${d.week}`);

describe("the next deadlines", () => {
  test("mid-split, the three after this week's", () => {
    expect(shown(nextDeadlines(SPLIT1, SPLIT1[3]!))).toEqual(["1/5", "1/6", "1/7"]);
  });

  test("near the split's end, before the next split's date is known, only what is left", () => {
    expect(shown(nextDeadlines(SPLIT1, SPLIT1[7]!))).toEqual(["1/9"]);
    expect(nextDeadlines(SPLIT1, SPLIT1[8]!)).toEqual([]);
  });

  test("once it is known, they roll on into the next split's first deadline and stop there", () => {
    const calendar = [...SPLIT1, ...SPLIT2];
    expect(shown(nextDeadlines(calendar, SPLIT1[7]!))).toEqual(["1/9", "2/1"]);
    expect(shown(nextDeadlines(calendar, SPLIT1[8]!))).toEqual(["2/1"]);
  });

  test("in the order they fall, whatever the calendar's order", () => {
    expect(shown(nextDeadlines([...SPLIT2, ...SPLIT1].reverse(), SPLIT1[6]!))).toEqual(["1/8", "1/9", "2/1"]);
  });
});
