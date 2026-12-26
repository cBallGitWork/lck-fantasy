// @vitest-environment node
// Points early in a week: its average before a game and its Flop row (spec/12, Points; Craig, 9 Dec 2026).
import { expect, test } from "vitest";
import { NONE } from "../../parts";
import { expectInOrder, text } from "../../testing/render";
import { POINTS_FIXTURE } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { YourWeek } from "./PointsSide";
import { PICK_WORDS, WORDS } from "./words";

test("before anyone has scored, the Average is a dash, not 0", () => {
  expectInOrder(text(<PointsPage data={{ ...POINTS_FIXTURE, average: null }} />), [WORDS.average, NONE, WORDS.highest]);
});

test("no Flop row until a starter has played", () => {
  const noFlop = POINTS_FIXTURE.yourWeek.filter((pick) => pick.label !== "Flop");
  const out = text(<YourWeek picks={noFlop} />);
  expect(out).toContain(PICK_WORDS.Star);
  expect(out).not.toContain(PICK_WORDS.Flop);
});
