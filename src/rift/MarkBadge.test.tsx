// @vitest-environment node
// The C's hover: "Scores ×1.5 this week (×2 under Double Captain)" (spec/12, Words). Case SQ-053.
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../fixtures/competition";
import { hovers, html } from "../testing/render";
import { DoubleCaptainOn, LineupCard, Tile } from ".";

const hoverOf = (multiplier: number) => ["C", `Scores ×${multiplier} this week`];

test("under Double Captain each C's hover says Double Captain's ×2, on a tile and on a card", () => {
  expect(DOUBLE_CAPTAIN_MULTIPLIER).toBe(2);
  const out = html(
    <DoubleCaptainOn on>
      <Tile slot="mid" name="Faker" team="T1" mark="C" />
      <LineupCard slot="bot" name="Ruler" team="GEN" mark="C" />
    </DoubleCaptainOn>,
  );
  expect(hovers(out)).toEqual([hoverOf(DOUBLE_CAPTAIN_MULTIPLIER), hoverOf(DOUBLE_CAPTAIN_MULTIPLIER)]);
});

test("without it the C's hover keeps the Captain's ×1.5", () => {
  const out = html(
    <DoubleCaptainOn on={false}>
      <Tile slot="mid" name="Faker" team="T1" mark="C" />
    </DoubleCaptainOn>,
  );
  expect(hovers(out)).toEqual([hoverOf(CAPTAIN_MULTIPLIER)]);
});
