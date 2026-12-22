import { describe, expect, test } from "vitest";
import { deadlinePassed, openGameweek } from "./gameweek";

describe("deadlinePassed", () => {
  test("not passed a moment before the deadline; passed at the deadline itself", () => {
    expect(deadlinePassed(1_000, 999)).toBe(false);
    expect(deadlinePassed(1_000, 1_000)).toBe(true);
  });
});

describe("openGameweek", () => {
  const gameweeks = [1, 2, 3].map((number) => ({ number, deadline: number * 1_000 }));

  test("the first whose deadline is still to come; the next one at the deadline itself", () => {
    expect(openGameweek(gameweeks, 0)?.number).toBe(1);
    expect(openGameweek(gameweeks, 1_999)?.number).toBe(2);
    expect(openGameweek(gameweeks, 2_000)?.number).toBe(3);
  });

  test("none once every deadline has passed", () => {
    expect(openGameweek(gameweeks, 3_000)).toBeUndefined();
  });
});
