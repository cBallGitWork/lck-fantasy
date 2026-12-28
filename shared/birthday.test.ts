import { expect, test, vi } from "vitest";
import rosters from "../data/lck/rosters-2027.json";
import { BIRTHDAYS, birthdayInWeek, birthdaysOf, birthdaysInWeek, birthdayWeekAt, hasBirthday } from "./birthday";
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

test("a birthday is the player's own region's: the LEC has no file, so no LEC player has one, nor takes an LCK player's (#1018)", () => {
  expect(birthdaysOf("lck")).toBe(BIRTHDAYS);
  expect(birthdaysOf("lec")).toEqual({});
});

test("on a site holding the LEC alone, nobody has a cake, Faker's name or not (#1018)", async () => {
  vi.resetModules();
  vi.stubGlobal("location", { pathname: "/lec/stats" });
  vi.stubGlobal("__FLOL_REGIONS__", "lec");
  try {
    const lec = await import("./birthday");
    expect(lec.BIRTHDAYS).toEqual({});
    const deadlines = (await import("./region")).SEASON_DATA.gameweeks.map((week) => Date.parse(week.deadline));
    for (const deadline of deadlines) expect(lec.hasBirthday("Faker", deadline)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

test("every first-team player in the 2027 rosters has a birthday, under the name the rosters give him", () => {
  const firstTeam = rosters.players.filter((player) => !("academy" in player));
  expect(firstTeam.length).toBeGreaterThanOrEqual(50);
  expect(firstTeam.filter(({ handle }) => BIRTHDAYS[handle] === undefined).map(({ team, handle }) => `${team} ${handle}`)).toEqual([]);
});

test("a handle is found in any case: a page's id is his handle in lower case (#1078)", () => {
  const at = Date.parse(SEASON_DATA.gameweeks[0]!.deadline);
  const { from, to } = birthdayWeekAt(SEASON_DATA.gameweeks, at)!;
  const [handle] = birthdaysInWeek(BIRTHDAYS, from, to, REGION.timeZone);
  if (handle === undefined) throw new Error("Nobody's birthday is in the season's first week");
  expect(hasBirthday(handle.toLowerCase(), at)).toBe(true);
  expect(hasBirthday(handle.toUpperCase(), at)).toBe(true);
});

test("the cake week follows the clock: the gameweek whose deadline last passed, to the next deadline; none before the first (UI-348)", () => {
  const weeks = [
    { number: 1, deadline: "2027-01-06T07:45:00Z" },
    { number: 2, deadline: "2027-01-13T07:45:00Z" },
  ];
  expect(birthdayWeekAt(weeks, Date.parse("2027-01-06T07:44:00Z"))).toBeNull();
  expect(birthdayWeekAt(weeks, Date.parse("2027-01-10T00:00:00Z"))).toEqual({ from: Date.parse(weeks[0]!.deadline), to: Date.parse(weeks[1]!.deadline) });
  // Past the last deadline, the last week runs a week on.
  expect(birthdayWeekAt(weeks, Date.parse("2027-01-14T00:00:00Z"))).toEqual({ from: Date.parse(weeks[1]!.deadline), to: Date.parse("2027-01-20T07:45:00Z") });
});

test("hasBirthday reads the season's week at the moment it is asked: an open tab moves on at a deadline", () => {
  const first = SEASON_DATA.gameweeks[0]!;
  const handle = Object.keys(BIRTHDAYS)[0]!;
  expect(hasBirthday(handle, Date.parse(first.deadline) - 1)).toBe(false);
  const week = birthdayWeekAt(SEASON_DATA.gameweeks, Date.parse(first.deadline))!;
  const inWeek = birthdaysInWeek(BIRTHDAYS, week.from, week.to, REGION.timeZone);
  for (const name of Object.keys(BIRTHDAYS)) expect(hasBirthday(name, Date.parse(first.deadline)), name).toBe(inWeek.has(name));
});
