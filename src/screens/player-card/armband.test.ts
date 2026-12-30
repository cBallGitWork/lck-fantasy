import { describe, expect, test } from "vitest";
import { armbandOf } from "./server";

describe("the armband a card's player wears (spec/04; #1222)", () => {
  const armband = { captain: "Faker", secondCaptain: "Chovy" };

  test("the Captain and Double Captain's second, each by id in lower case; anyone else neither", () => {
    expect(armbandOf(armband, "faker")).toEqual({ captain: true, second: false });
    expect(armbandOf(armband, "chovy")).toEqual({ captain: false, second: true });
    expect(armbandOf(armband, "zeus")).toEqual({ captain: false, second: false });
  });

  test("no second without Double Captain, and neither with no team", () => {
    expect(armbandOf({ captain: "Faker" }, "chovy")).toEqual({ captain: false, second: false });
    expect(armbandOf(undefined, "faker")).toEqual({ captain: false, second: false });
  });
});
