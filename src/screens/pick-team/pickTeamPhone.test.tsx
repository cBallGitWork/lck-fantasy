// @vitest-environment node
import { expect, test, vi } from "vitest";
import { html, text } from "../../testing/render";
import { PICK_TEAM_STATES } from "./fixtures";
import { view } from "./pick-team.setup";

// Rift view on a phone (approved/pick-team/, What binds 24): the page as a narrow window draws it.
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

test("a phone's tile names no role but the Flex's and the Coach's, as icons; the Flex's says the role he plays, and his news keeps its day", () => {
  const markup = html(view(PICK_TEAM_STATES.pick));
  expect(markup.match(/class="week-rift__named"/g)).toHaveLength(2);
  expect(markup).not.toContain('class="week-rift__role"');
  const out = text(view(PICK_TEAM_STATES.pick));
  expect(out).toContain("Flex · Top");
  expect(out).toMatch(/Not starting Wed/);
  expect(out).toContain("T1 Fakerv KT, GEN");
});
