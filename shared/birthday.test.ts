import { expect, test } from "vitest";
import { BIRTHDAY_WEEK, BIRTHDAYS, birthdayInWeek, birthdaysInWeek } from "./birthday";
import { REGION, SEASON_DATA } from "./region";

const SEOUL = "Asia/Seoul";
/** A gameweek from a Wednesday's 16:45 deadline in Seoul to the next Wednesday's. */
const FROM = Date.parse("2027-01-13T07:45:00Z");
const TO = Date.parse("2027-01-20T07:45:00Z");

test("a birthday is in the gameweek from its deadline's day up to the next deadline's day, read in the competition's zone (spec/13-korean-touches.md:53-54; UI-348)", () => {
  expect(birthdayInWeek("1999-01-13", FROM, TO, SEOUL)).toBe(true);
  expect(birthdayInWeek("2001-01-19", FROM, TO, SEOUL)).toBe(true);
  // The next deadline's day plays the next week's series.
  expect(birthdayInWeek("2001-01-20", FROM, TO, SEOUL)).toBe(false);
  expect(birthdayInWeek("2001-01-12", FROM, TO, SEOUL)).toBe(false);
  expect(birthdayInWeek("1996-05-07", FROM, TO, SEOUL)).toBe(false);
});

test("a week across New Year finds both years' birthdays; 29 February falls on 1 March without one", () => {
  const from = Date.parse("2026-12-30T07:45:00Z");
  const to = Date.parse("2027-01-06T07:45:00Z");
  expect(birthdayInWeek("1985-12-31", from, to, SEOUL)).toBe(true);
  expect(birthdayInWeek("1985-01-01", from, to, SEOUL)).toBe(true);
  expect(birthdayInWeek("2000-02-29", Date.parse("2027-02-24T07:45:00Z"), Date.parse("2027-03-03T07:45:00Z"), SEOUL)).toBe(true);
  expect(() => birthdayInWeek("May 7", from, to, SEOUL)).toThrow("YYYY-MM-DD");
});

test("birthdays come with the player data: the competition's file, by handle, and a player without one gets no cake", () => {
  expect(BIRTHDAYS.Faker).toBe("1996-05-07");
  expect(BIRTHDAYS.Ssong).toBeUndefined();
  expect(birthdaysInWeek({ Faker: "1996-05-07", Kiin: "1999-05-28" }, Date.parse("2027-05-05T07:45:00Z"), Date.parse("2027-05-12T07:45:00Z"), SEOUL)).toEqual(new Set(["Faker"]));
});

test("the cake week is the season's gameweek now: the last one past its deadline, to the next's", () => {
  const now = SEASON_DATA.gameweeks.filter((g) => g.state !== "toCome").at(-1)!;
  const next = SEASON_DATA.gameweeks.find((g) => g.number === now.number + 1)!;
  expect(BIRTHDAY_WEEK).toEqual(birthdaysInWeek(BIRTHDAYS, Date.parse(now.deadline), Date.parse(next.deadline), REGION.timeZone));
});
