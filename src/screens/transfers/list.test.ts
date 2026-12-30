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
  test("everyone not in the squad, by points, none greyed", () => {
    expect(names(PICTURE_PLAN).slice(0, 6)).toEqual(["Chovy", "Keria", "Oner", "ShowMaker", "Aiming", "Clozer"]);
    expect(names(PICTURE_PLAN)).not.toContain("Kingen");
    expect(names(EMPTY_PLAN)).toContain("Kingen");
  });

  test("with no one sold, coaches can be browsed under the Coach chip (spec/12, The list's role chips)", () => {
    const coaches = PLAYERS.filter((p) => p.role === "coach" && !SQUAD.some((s) => s.id === p.id)).map((p) => p.name);
    expect(coaches.length).toBeGreaterThan(0);
    expect(names(EMPTY_PLAN, { role: "coach" }).sort()).toEqual([...coaches].sort());
  });

  test("the list opens on the sold player's role, whatever slot he stood in, and on All roles before any sale (What binds 9)", () => {
    expect(roleFilterFor(SQUAD, removed("top"), MINS)).toBe("top");
    expect(roleFilterFor(SQUAD, removed("flex"), MINS)).toBe("top");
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
    // Two short, each slot asks for its own; two open with one short, neither has to be it.
    expect(roleNeeded(SQUAD, { sold: { bot: null, sup: null }, replacing: "sup" }, "sup", MINS)).toBe("sup");
    expect(roleNeeded(SQUAD, { sold: { top: null, flex: null }, replacing: "flex" }, "flex", MINS)).toBeUndefined();
  });

  test("a role chip, the search, the team filter and the sort each narrow or reorder it", () => {
    expect(names(PICTURE_PLAN, { role: "sup" })).toEqual(["Keria", "Lehends", "Pollu"]);
    expect(names(PICTURE_PLAN, { search: "cl" })).toEqual(["Clozer", "Clear"]);
    expect(names(PICTURE_PLAN, { team: "BRO" })).toEqual(["Clozer", "Pollu"]);
    expect(names(PICTURE_PLAN, { sort: "price" }).slice(0, 2)).toEqual(["Chovy", "Oner"]);
  });
});
