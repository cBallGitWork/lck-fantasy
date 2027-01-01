// @vitest-environment node
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { hovers, html } from "../../testing/render";
import { POINTS_FIXTURE } from "./fixtures";
import { PointsPage } from "./PointsPage";

// Points' words and their hovers (spec/12, Words).
test("Points' C (on the Captain's slot or tile), Flex and Killer each carry their hover's line in both views, and Captain and every tier open their rule", () => {
  for (const view of ["rift", "slots"] as const) {
    const page = html(<PointsPage view={view} data={POINTS_FIXTURE} open="Faker" />);
    const out = hovers(page);
    expect(page).toMatch(/href="\/help#captain"[^>]*>Captain/);
    for (const tier of ["Emerald I", "Diamond IV", "Emerald II"]) expect(page).toMatch(new RegExp(`href="/help#ranks"[^>]*>${tier}<`));
    expect(out).toContainEqual(["C", `Scores ×${CAPTAIN_MULTIPLIER} this week, rounded down`]);
    expect(out).toContainEqual(["Flex", "Any role"]);
    expect(out).toContainEqual(["Killers", "Top scorer you don't own"]);
    expect(out.map(([word]) => word)).not.toContain("Stars");
  }
});
