import { expect, test } from "vitest";
import { html } from "../../testing/render";
import { PointsTile } from "..";

test("points stand on their tile, a series' a step larger, and points that don't count have none", () => {
  expect(html(<PointsTile>5</PointsTile>)).toBe('<b class="points-tile num">5</b>');
  expect(html(<PointsTile series>12</PointsTile>)).toContain("points-tile--series");
  expect(html(<PointsTile off>2</PointsTile>)).toContain("points-tile--off");
});
