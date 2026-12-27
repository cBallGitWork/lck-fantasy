import { expect, test } from "vitest";
import { seriesHoldingRelease } from "../scripts/matchDay.mjs";

const BERLIN = "Europe/Berlin";

/** Whether a series starting at `start` holds a release at `now`. */
const holds = (start: string, now: string, over?: boolean) =>
  seriesHoldingRelease([{ teams: ["G2", "FNC"], startsAt: Date.parse(start), over }], Date.parse(now), BERLIN).length > 0;

test("a series later today, or already played today, holds a release", () => {
  expect(holds("2027-01-15T16:00:00Z", "2027-01-15T07:00:00Z")).toBe(true);
  expect(holds("2027-01-15T16:00:00Z", "2027-01-15T22:30:00Z", true)).toBe(true);
});

test("the day is the region's own, not UTC's", () => {
  // Berlin is an hour ahead: 23:30 UTC on the 14th is already the 15th there.
  expect(holds("2027-01-15T16:00:00Z", "2027-01-14T23:30:00Z")).toBe(true);
  expect(holds("2027-01-15T16:00:00Z", "2027-01-14T22:30:00Z")).toBe(false);
});

test("a series that ran past midnight holds a release until it is over", () => {
  expect(holds("2027-01-15T20:00:00Z", "2027-01-15T23:30:00Z", false)).toBe(true);
  expect(holds("2027-01-15T20:00:00Z", "2027-01-15T23:30:00Z", true)).toBe(false);
});

test("an old series never marked over holds nothing", () => {
  expect(holds("2027-01-15T16:00:00Z", "2027-01-19T10:00:00Z", false)).toBe(false);
});
