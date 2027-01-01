// @vitest-environment node
import { describe, expect, test } from "vitest";
import { removed } from "../../testing/plans";
import { PICTURE_PLAN, PLAYERS, RULES, SQUAD } from "./fixtures";
import { listRows, NO_FILTERS, roleFilterFor } from "./list";
import type { ListFilters } from "../../rift";
import { EMPTY_PLAN, roleNeeded, type Plan } from "./plan";

const MINS = RULES.minPerRole;
const names = (plan: Plan, filters: Partial<ListFilters> = {}) => listRows(SQUAD, plan, PLAYERS, { ...NO_FILTERS, ...filters }).map((p) => p.name);

describe("the list", () => {
  test("everyone by points, your own in their place, the one just bought too (Craig, 31 Dec 2026)", () => {
    expect(names(PICTURE_PLAN).slice(0, 6)).toEqual(["Chovy", "Faker", "Keria", "Ruler", "Zeus", "Oner"]);
    for (const plan of [EMPTY_PLAN, PICTURE_PLAN]) expect(names(plan).sort()).toEqual(PLAYERS.map((p) => p.name).sort());
  });

  test("the sold player the list is replacing stands over it, so not in it too; another sold is in it, to be bought back", () => {
    expect(names(removed("flex"))).not.toContain("Siwoo");
    expect(names(removed("flex"))).toHaveLength(PLAYERS.length - 1);
    const two = names(removed("flex", "mid"));
    expect(two).not.toContain("Faker");
    expect(two).toContain("Siwoo");
  });

  test("with no one sold, coaches can be browsed under the Coach chip (spec/12, The list's role chips)", () => {
    const coaches = PLAYERS.filter((p) => p.role === "coach").map((p) => p.name);
    expect(coaches.length).toBeGreaterThan(0);
    expect(names(EMPTY_PLAN, { role: "coach" }).sort()).toEqual([...coaches].sort());
  });

  test("the list opens on the sold player's role, on the bench too; on All roles for the Flex, which takes any, and before any sale (What binds 11)", () => {
    expect(roleFilterFor(SQUAD, removed("top"), MINS)).toBe("top");
    expect(roleFilterFor(SQUAD, removed("flex"), MINS)).toBeNull();
    expect(roleFilterFor(SQUAD, removed("bench1"), MINS)).toBe("mid");
    expect(roleFilterFor(SQUAD, removed("coach"), MINS)).toBe("coach");
    expect(roleFilterFor(SQUAD, EMPTY_PLAN, MINS)).toBeNull();
  });

  test("it opens on the role the squad is left without, where that is not the sold player's own (spec/03, Roles in a transfer)", () => {
    // Zeus out for a mid, as Siwoo in the Flex is a Top; now Siwoo goes too, and only a Top will do.
    const mid = PLAYERS.find((p) => p.role === "mid")!;
    expect(roleNeeded(SQUAD, { sold: { top: null }, replacing: "top" }, "top", MINS)).toBeUndefined();
    const plan: Plan = { sold: { top: mid, flex: null }, replacing: "flex" };
    expect(roleNeeded(SQUAD, plan, "flex", MINS)).toBe("top");
    expect(roleFilterFor(SQUAD, plan, MINS)).toBe("top");
    // Two short, each slot asks for its own; two open with one short, neither has to be it.
    expect(roleNeeded(SQUAD, { sold: { bot: null, sup: null }, replacing: "sup" }, "sup", MINS)).toBe("sup");
    expect(roleNeeded(SQUAD, { sold: { top: null, flex: null }, replacing: "flex" }, "flex", MINS)).toBeUndefined();
  });

  test("a role chip, the search, the team filter and the sort each narrow or reorder it", () => {
    expect(names(PICTURE_PLAN, { role: "sup" })).toEqual(["Keria", "Delight", "Lehends", "Pollu"]);
    expect(names(PICTURE_PLAN, { search: "cl" })).toEqual(["Clozer", "Clear"]);
    expect(names(PICTURE_PLAN, { team: "BRO" })).toEqual(["Clozer", "Pollu"]);
    expect(names(PICTURE_PLAN, { sort: "price" }).slice(0, 3)).toEqual(["Faker", "Chovy", "Ruler"]);
  });
});
