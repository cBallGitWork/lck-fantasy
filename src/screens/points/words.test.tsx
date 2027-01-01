// @vitest-environment node
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { hovers, html } from "../../testing/render";
import { POINTS_FIXTURE } from "./fixtures";
import { PointsPage } from "./PointsPage";

// Points' words and their hovers (spec/12, Words).
test("Points' C (on the Captain's slot or tile), Flex, tiers and Killer each carry their hover's line in both views", () => {
  for (const view of ["rift", "slots"] as const) {
    const out = hovers(html(<PointsPage view={view} data={POINTS_FIXTURE} open="Faker" />));
    expect(out).toContainEqual(["C", `Scores ×${CAPTAIN_MULTIPLIER} this week, rounded down`]);
    expect(out).toContainEqual(["Flex", "Any role"]);
    expect(out).toContainEqual(["Emerald I", "Overall rank as a LoL tier"]);
    expect(out).toContainEqual(["Diamond IV", "Overall rank as a LoL tier"]);
    expect(out).toContainEqual(["Emerald II", "Overall rank as a LoL tier"]);
    expect(out).toContainEqual(["Killers", "Top scorer you don't own"]);
    expect(out.map(([word]) => word)).not.toContain("Stars");
  }
});
