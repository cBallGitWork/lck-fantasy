// @vitest-environment node
// The C's hover: "Scores ×1.5 this week, rounded down" (spec/12, Words). Case SQ-053; Double Captain's ×2 is on Pick Team's own Cs (double-captain.test.tsx).
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../fixtures/week3";
import { hovers, html } from "../testing/render";
import { MarkBadge, markNews } from ".";

test("the C beside a name reads Captain and hovers the competition's multiplier; as a fact's mark it is unread, with no hover", () => {
  const badge = html(<MarkBadge mark="C" />);
  expect(badge).toContain('role="img" aria-label="Captain">C</span>');
  expect(hovers(badge)).toEqual([["C", `Scores ×${CAPTAIN_MULTIPLIER} this week, rounded down`]]);
  const fact = html(<MarkBadge mark="C" fact />);
  expect(fact).toContain('aria-hidden="true"');
  expect(hovers(fact)).toEqual([]);
  expect(markNews("Faker", "C")).toBe("Faker is your Captain");
});
