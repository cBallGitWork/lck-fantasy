import { describe, expect, test, vi } from "vitest";
import { daysBefore, nextMidnight, zoneDate, zoneYear } from "./zone";

const KST = "Asia/Seoul";
/** A moment in Seoul in Jan 2027, `day` days after the 12th. */
const kst = (day: number, hour: number, minute = 0) => Date.UTC(2027, 0, 12 + day, hour - 9, minute);

// Convex stops a job whose own code runs for a second, and a season of deadlines is read once a manager.
test("a zone's clock is made once, however many moments are read", () => {
  const made = vi.spyOn(Intl, "DateTimeFormat");
  for (let day = 0; day < 20; day++) zoneDate(kst(day, 8), "Asia/Tokyo");
  expect(made).toHaveBeenCalledTimes(1);
  made.mockRestore();
});

describe("zoneDate", () => {
  test("is the instant's date in the zone, not in UTC", () => {
    // 08:00 in Seoul on the 13th is 23:00 UTC on the 12th.
    expect(zoneDate(kst(1, 8), KST)).toBe(Date.UTC(2027, 0, 13));
    expect(zoneDate(kst(1, 23, 59), KST)).toBe(Date.UTC(2027, 0, 13));
  });
});

// spec/10-season-and-gameweeks.md: dates go by the competition's own clock, not UTC (Craig, 9 Dec 2026).
describe("zoneYear", () => {
  test("a game at 00:30 KST on 1 January is the new year's, though UTC is still on 31 December", () => {
    const newYear = kst(-11, 0, 30);
    expect(new Date(newYear).getUTCFullYear()).toBe(2026);
    expect(zoneYear(newYear, KST)).toBe(2027);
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

describe("daysBefore", () => {
  const CET = "Europe/Berlin";

  test("is the same wall clock that many calendar days before", () => {
    expect(daysBefore(kst(14, 16, 45), 14, KST)).toBe(kst(0, 16, 45));
    expect(daysBefore(kst(14, 16, 45) + 633, 14, KST)).toBe(kst(0, 16, 45) + 633);
  });

  test("keeps the wall clock across a clock change (spec/03, Between the splits; TR-098)", () => {
    // Berlin's clocks go forward on 28 Mar 2027: 17:45 CEST on 7 Apr is 15:45 UTC; 17:45 CET on 24 Mar is 16:45 UTC.
    expect(daysBefore(Date.UTC(2027, 3, 7, 15, 45), 14, CET)).toBe(Date.UTC(2027, 2, 24, 16, 45));
    // And back on 31 Oct 2027: 17:45 CET on 3 Nov is 16:45 UTC; 17:45 CEST on 20 Oct is 15:45 UTC.
    expect(daysBefore(Date.UTC(2027, 10, 3, 16, 45), 14, CET)).toBe(Date.UTC(2027, 9, 20, 15, 45));
  });
});
