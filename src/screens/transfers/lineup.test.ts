// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SQUAD_SLOTS } from "../../rift";
import { removed } from "../../testing/plans";
import { PICTURE_PLAN, SQUAD } from "./fixtures";
import { holdersOf } from "./lineup";

describe("the nine by slot", () => {
  test("each slot has its one holder, whatever his role: the bought Top in the Flex, two KT players on the bench", () => {
    const held = holdersOf(SQUAD, PICTURE_PLAN);
    expect(Object.keys(held).sort()).toEqual([...SQUAD_SLOTS].sort());
    expect(SQUAD_SLOTS.map((slot) => [slot, held[slot].player.name, held[slot].empty])).toEqual([
      ["top", "Zeus", false],
      ["jng", "Canyon", false],
      ["mid", "Faker", false],
      ["bot", "Ruler", false],
      ["sup", "Delight", false],
      ["flex", "Kingen", false],
      ["coach", "kkOma", false],
      ["bench1", "Bdd", false],
      ["bench2", "Cuzz", false],
    ]);
  });

  test("an empty slot is still held, by the one sold, marked empty", () => {
    expect(holdersOf(SQUAD, removed("top")).top).toMatchObject({ slot: "top", empty: true, player: { name: "Zeus" } });
  });
});
