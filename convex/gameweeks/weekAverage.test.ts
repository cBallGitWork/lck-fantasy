import { describe, expect, test } from "vitest";
import { flooredAverage, weekAverages, type AveragedWeek } from "./weekAverage";

const CAPTAIN_MULTIPLIER = 1.5; // spec/04's, a fixture value: the live one is data
const DOUBLE_CAPTAIN_MULTIPLIER = 2; // spec/06's, a fixture value: the live one is data
const GAMEWEEK = 3;
const PLAYED = true;

const week = (total: number, captain = 0, firstGameweek = 1, captainMultiplier = CAPTAIN_MULTIPLIER): AveragedWeek => ({ firstGameweek, total, captain, captainMultiplier });

describe("Points' week Average (spec/12, Points; Craig, 30 Nov 2026)", () => {
  test("rounds down: 61.7 shows as 61", () => {
    expect(flooredAverage([61, 62, 62])).toBe(61);
    expect(flooredAverage([-3, -4])).toBe(-4);
  });

  test("with nobody to average, 0", () => {
    expect(flooredAverage([])).toBe(0);
  });

  test("totals after hits: 60 with a −4 hit puts 56 in", () => {
    expect(weekAverages([week(60 - 4), week(60)], GAMEWEEK, PLAYED).average).toBe(58);
  });

  test("a manager whose first scoring week is later is left out; one whose players all sat out counts as 0", () => {
    expect(weekAverages([week(60), week(0), week(90, 0, GAMEWEEK + 1)], GAMEWEEK, PLAYED).average).toBe(30);
  });

  test("before anyone has scored, both are a dash, not 0 (Craig, 9 Dec 2026)", () => {
    expect(weekAverages([week(-4), week(0)], GAMEWEEK, false)).toEqual({ average: null, captain: null });
    expect(weekAverages([week(0, 0, GAMEWEEK + 1)], GAMEWEEK, PLAYED)).toEqual({ average: null, captain: null });
  });
});

describe("The average Captain (spec/12, Points; Craig, 30 Nov 2026)", () => {
  test("after the ×1.5, one with no game counted as 0, rounded down: 25, 19 and 0 average 14", () => {
    expect(weekAverages([week(0, 17), week(0, 13), week(0, 0)], GAMEWEEK, PLAYED).captain).toBe(14);
  });

  test("over the same managers as the Average: a late joiner's Captain is left out", () => {
    expect(weekAverages([week(0, 10), week(0, 30, GAMEWEEK + 1)], GAMEWEEK, PLAYED).captain).toBe(15);
  });

  test("a Double Captain week puts the first Captain in at ×2: Faker's 10 is 20, not 15 (Craig, 8 Dec 2026)", () => {
    expect(weekAverages([week(0, 10, 1, DOUBLE_CAPTAIN_MULTIPLIER)], GAMEWEEK, PLAYED).captain).toBe(20);
  });

  test("each Captain at his own manager's multiplier: 20 under Double Captain and 15 in a normal week average 17", () => {
    expect(weekAverages([week(0, 10, 1, DOUBLE_CAPTAIN_MULTIPLIER), week(0, 10)], GAMEWEEK, PLAYED).captain).toBe(17);
  });
});
