// @vitest-environment node
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { hovers, html } from "../../testing/render";
import { PICK_TEAM_STATES } from "./fixtures";
import { view } from "./pick-team.setup";

// Pick Team's words and their hovers (spec/12, Words).
test("Pick Team's C and Flex carry their hover's line, in Rift view and Card view", () => {
  for (const state of [PICK_TEAM_STATES.rift, { ...PICK_TEAM_STATES.rift, view: "cards" as const }]) {
    const out = hovers(html(view(state)));
    expect(out).toContainEqual(["C", `Scores ×${CAPTAIN_MULTIPLIER} this week`]);
    expect(out).toContainEqual(["Flex", "Any role"]);
  }
});
