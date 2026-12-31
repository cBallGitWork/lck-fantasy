import { afterEach, describe, expect, test, vi } from "vitest";
import { browserZone, countdownFigures, countdownFiguresIn, countdownOf, countdownText, dayInRow, FALLBACK_ZONE, momentIn, shownZone } from "./time";

const LONDON = "Europe/London";

describe("a moment reads am/pm, lower case, no space, no leading zero (Craig, 19 Nov 2026)", () => {
  test("morning, afternoon, noon and midnight", () => {
    expect(momentIn("2027-01-20T07:45:00Z", LONDON)).toBe("Wed 20 Jan 7:45am");
    expect(momentIn("2027-01-20T22:30:00Z", LONDON)).toBe("Wed 20 Jan 10:30pm");
    expect(momentIn("2027-01-20T12:00:00Z", LONDON)).toBe("Wed 20 Jan 12:00pm");
    expect(momentIn("2027-01-20T00:00:00Z", LONDON)).toBe("Wed 20 Jan 12:00am");
  });

  test("a day never shows without its date (Craig, 31 Dec 2026)", () => {
    expect(momentIn("2026-12-30T07:45:00Z", LONDON)).toBe("Wed 30 Dec 7:45am");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { time: false })).toBe("Wed 30 Dec");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { time: false, long: true })).toBe("Wednesday 30 Dec");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { day: false })).toBe("7:45am");
  });

  test("a player's row drops the month and keeps the day and date, one figure or two", () => {
    expect(dayInRow(momentIn("2027-01-20T07:45:00Z", LONDON, { time: false }))).toBe("Wed 20");
    expect(dayInRow(momentIn("2027-02-03T07:45:00Z", LONDON, { time: false }))).toBe("Wed 3");
  });
});

describe("with no zone, or one that no longer exists, times show in UTC (spec/12, Craig, 9 Dec 2026)", () => {
  afterEach(() => vi.restoreAllMocks());

  test("a picked zone no browser knows shows UTC, and an empty one too", () => {
    expect(momentIn("2027-01-20T07:45:00Z", "Mars/Olympus")).toBe("Wed 20 Jan 7:45am");
    expect(momentIn("2027-01-20T07:45:00Z", "")).toBe("Wed 20 Jan 7:45am");
    expect(shownZone("Mars/Olympus")).toBe(FALLBACK_ZONE);
    expect(shownZone("Asia/Seoul")).toBe("Asia/Seoul");
  });

  test("a browser that reports no zone gives UTC", () => {
    const options = Intl.DateTimeFormat().resolvedOptions();
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ ...options, timeZone: "" });
    expect(browserZone()).toBe(FALLBACK_ZONE);
  });
});

test("a countdown's words give back the figures they were written from, days only while there are any", () => {
  for (const minutes of [5495, 585, 1]) expect(countdownFiguresIn(countdownText(countdownOf(minutes)))).toEqual(countdownFigures(countdownOf(minutes)));
  expect(countdownFiguresIn("3d 19h 35m")).toEqual([{ n: 3, unit: "d" }, { n: 19, unit: "h" }, { n: 35, unit: "m" }]);
  expect(countdownFiguresIn("")).toEqual([]);
});
