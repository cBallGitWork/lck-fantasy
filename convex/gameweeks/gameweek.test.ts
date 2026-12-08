import { describe, expect, test } from "vitest";
import { deadlinePassed } from "./gameweek";

describe("deadlinePassed", () => {
  test("not passed a moment before the deadline; passed at the deadline itself", () => {
    expect(deadlinePassed(1_000, 999)).toBe(false);
    expect(deadlinePassed(1_000, 1_000)).toBe(true);
  });
});
