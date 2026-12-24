// @vitest-environment node
import { describe, expect, test } from "vitest";
import { removed } from "../../testing/plans";
import { PICTURE_PLAN, SQUAD } from "./fixtures";
import { byRole } from "./lineup";
import { groupAt } from "./spots";

describe("the nine by role", () => {
  test("grouped by role, the coach last; the one in his own slot first", () => {
    expect(byRole(SQUAD, PICTURE_PLAN).map((g) => [g.role, g.holders.map((h) => h.player.name)])).toEqual([
      ["top", ["Zeus", "Kingen"]],
      ["jng", ["Canyon", "Cuzz"]],
      ["mid", ["Faker", "Bdd"]],
      ["bot", ["Ruler"]],
      ["sup", ["Delight"]],
      ["coach", ["kkOma"]],
    ]);
  });

  test("an empty slot is still held, by the one sold, marked empty", () => {
    const top = byRole(SQUAD, removed("top"))[0]!;
    expect(top.holders.find((h) => h.slot === "top")).toMatchObject({ empty: true, player: { name: "Zeus" } });
  });

  test("a role's group stands at its place; a second Bot moves the bots' group left, clear of the Support", () => {
    expect(groupAt("mid", 2)).toEqual(groupAt("mid", 1));
    const [one, two] = [groupAt("bot", 1), groupAt("bot", 2)];
    expect(two[0]).toBeLessThan(one[0]);
    expect(two[1]).toBe(one[1]);
  });
});
