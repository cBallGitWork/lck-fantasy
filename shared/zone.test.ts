import { describe, expect, test } from "vitest";
import { nextMidnight, zoneDate } from "./zone";

const KST = "Asia/Seoul";
/** A moment in Seoul in Jan 2027, `day` days after the 12th. */
const kst = (day: number, hour: number, minute = 0) => Date.UTC(2027, 0, 12 + day, hour - 9, minute);

describe("zoneDate", () => {
  test("is the instant's date in the zone, not in UTC", () => {
    // 08:00 in Seoul on the 13th is 23:00 UTC on the 12th.
    expect(zoneDate(kst(1, 8), KST)).toBe(Date.UTC(2027, 0, 13));
    expect(zoneDate(kst(1, 23, 59), KST)).toBe(Date.UTC(2027, 0, 13));
  });
});

describe("nextMidnight", () => {
  test("is the start of the next day in the zone", () => {
    expect(nextMidnight(kst(1, 17), KST)).toBe(kst(2, 0));
    expect(nextMidnight(kst(1, 0), KST)).toBe(kst(2, 0));
    expect(nextMidnight(kst(1, 23, 30), KST)).toBe(kst(2, 0));
  });

  test("holds across a clock change", () => {
    // London's clocks go forward at 01:00 UTC on 28 Mar 2027: midnight on the 29th is 23:00 UTC on the 28th.
    expect(nextMidnight(Date.UTC(2027, 2, 28, 12), "Europe/London")).toBe(Date.UTC(2027, 2, 28, 23));
  });
});
