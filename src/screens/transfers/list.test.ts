// @vitest-environment node
import { describe, expect, test } from "vitest";
import { removed } from "../../testing/plans";
import { PICTURE_PLAN, PLAYERS, SQUAD, TRANSFERS_PICTURE } from "./fixtures";
import { listRows, NO_FILTERS, roleFilterFor, type ListFilters } from "./list";
import { EMPTY_PLAN, type Plan } from "./rules";
import { weekAgainst } from "./weekAgainst";

const names = (plan: Plan, filters: Partial<ListFilters> = {}) => listRows(SQUAD, plan, PLAYERS, { ...NO_FILTERS, ...filters }).map((p) => p.name);

describe("the list", () => {
  test("everyone not in the squad, by points, none greyed", () => {
    expect(names(PICTURE_PLAN).slice(0, 6)).toEqual(["Chovy", "Keria", "Oner", "ShowMaker", "Aiming", "Clozer"]);
    expect(names(PICTURE_PLAN)).not.toContain("Kingen");
    expect(names(EMPTY_PLAN)).toContain("Kingen");
  });

  test("with no one sold, coaches can be browsed under the Coach chip (spec/12, The list's role chips)", () => {
    const coaches = PLAYERS.filter((p) => p.role === "coach").map((p) => p.name);
    expect(coaches.length).toBeGreaterThan(0);
    expect(names(EMPTY_PLAN, { role: "coach" }).sort()).toEqual([...coaches].sort());
  });

  test("the list opens on the sold player's role, whatever slot he stood in, and on All roles before any sale (What binds 9)", () => {
    expect(roleFilterFor(SQUAD, removed("top"))).toBe("top");
    expect(roleFilterFor(SQUAD, removed("flex"))).toBe("top");
    expect(roleFilterFor(SQUAD, removed("bench1"))).toBe("mid");
    expect(roleFilterFor(SQUAD, removed("coach"))).toBe("coach");
    expect(roleFilterFor(SQUAD, EMPTY_PLAN)).toBe("all");
  });

  test("a role chip, the search, the team filter and the sort each narrow or reorder it", () => {
    expect(names(PICTURE_PLAN, { role: "sup" })).toEqual(["Keria", "Lehends", "Pollu"]);
    expect(names(PICTURE_PLAN, { search: "cl" })).toEqual(["Clozer", "Clear"]);
    expect(names(PICTURE_PLAN, { team: "BRO" })).toEqual(["Clozer", "Pollu"]);
    expect(names(PICTURE_PLAN, { sort: "price" }).slice(0, 2)).toEqual(["Chovy", "Oner"]);
    expect(names(PICTURE_PLAN, { sort: "form" }).slice(0, 2)).toEqual(["Chovy", "Keria"]);
  });

  test("Next is both of the week's opponents in the order played, no day (Craig, 26 Nov 2026)", () => {
    expect(weekAgainst(TRANSFERS_PICTURE.fixtures, "HLE")).toBe("DK, NS");
    expect(weekAgainst(TRANSFERS_PICTURE.fixtures, "XXX")).toBe("");
  });
});
