import { afterEach, describe, expect, test, vi } from "vitest";
import { browserZone, countdownFigures, countdownFiguresIn, countdownOf, countdownText, deadlineIn, FALLBACK_ZONE, momentIn, shownZone } from "./time";

const LONDON = "Europe/London";

describe("a moment reads am/pm, lower case, no space, no leading zero (Craig, 19 Nov 2026)", () => {
  test("morning, afternoon, noon and midnight", () => {
    expect(momentIn("2027-01-20T07:45:00Z", LONDON)).toBe("Wed 7:45am");
    expect(momentIn("2027-01-20T22:30:00Z", LONDON)).toBe("Wed 10:30pm");
    expect(momentIn("2027-01-20T12:00:00Z", LONDON)).toBe("Wed 12:00pm");
    expect(momentIn("2027-01-20T00:00:00Z", LONDON)).toBe("Wed 12:00am");
  });

  test("with the date, and the date alone", () => {
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { date: true })).toBe("Wed 30 Dec 7:45am");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { date: true, time: false })).toBe("Wed 30 Dec");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { date: true, dayName: false })).toBe("30 Dec 7:45am");
    expect(momentIn("2026-12-30T07:45:00Z", LONDON, { date: true, time: false, dayName: false })).toBe("30 Dec");
  });
});

test("a deadline a week or more off reads with its date, a nearer or passed one with its day", () => {
  const at = Date.parse("2027-01-15T15:45:00Z");
  expect(deadlineIn(at, LONDON, Date.parse("2027-01-08T15:45:00Z"))).toBe("15 Jan 3:45pm");
  expect(deadlineIn(at, LONDON, Date.parse("2027-01-08T15:46:00Z"))).toBe("Fri 3:45pm");
  expect(deadlineIn(at, LONDON, Date.parse("2027-01-15T16:00:00Z"))).toBe("Fri 3:45pm");
});

describe("with no zone, or one that no longer exists, times show in UTC (spec/12, Craig, 9 Dec 2026)", () => {
  afterEach(() => vi.restoreAllMocks());

  test("a picked zone no browser knows shows UTC, and an empty one too", () => {
    expect(momentIn("2027-01-20T07:45:00Z", "Mars/Olympus")).toBe("Wed 7:45am");
    expect(momentIn("2027-01-20T07:45:00Z", "")).toBe("Wed 7:45am");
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
