import { describe, expect, test } from "vitest";
import { deadlinePassed } from "./gameweek";

describe("deadlinePassed", () => {
  test("hidden until the gameweek's deadline, then shown", () => {
    expect(deadlinePassed(1_000, 999)).toBe(false);
    expect(deadlinePassed(1_000, 1_000)).toBe(true);
  });
});
