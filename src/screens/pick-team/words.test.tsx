// @vitest-environment node
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { captainHint } from "../../parts/words";
import { hovers, html, text } from "../../testing/render";
import { PICK_TEAM_STATES } from "./fixtures";
import { NONE_TAPPED, view } from "./pick-team.setup";

// Pick Team's words and their hovers (spec/12, Words).
test("Pick Team's C and Flex carry their hover's line, whoever is tapped, in Rift view and in List view", () => {
  for (const state of [PICK_TEAM_STATES.pick, PICK_TEAM_STATES.swap, NONE_TAPPED]) {
    const out = hovers(html(view(state)));
    expect(out).toContainEqual(["C", captainHint(state.draft.buff === "doubleCaptain" ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER)]);
    expect(out).toContainEqual(["Flex", "Any role"]);
  }
});

test("no hangul stands on the page, the shirts' own artwork apart (plate.md, Rules)", () => {
  for (const state of [PICK_TEAM_STATES.pick, PICK_TEAM_STATES.slots]) expect(text(view(state))).not.toMatch(/[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/);
});
