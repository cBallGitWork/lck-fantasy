// @vitest-environment node
// Points' week so far, its averages before a game and its Flop row (spec/12, Points; Craig, 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { NONE } from "../../parts";
import { expectInOrder, text } from "../../testing/render";
import { POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { YourWeek } from "./PointsSide";
import { startersProgress } from "./progress";
import type { PointsSeries } from "./types";
import { PICK_WORDS, progressLine, WORDS } from "./words";

const inState = (...states: PointsSeries["state"][]) => ({ series: states.map((state) => ({ state }) as PointsSeries) });

describe("the starters so far", () => {
  test("live beats to play, to play beats played; a starter with no series is in none", () => {
    const starters = [inState("final"), inState("notFinal"), inState("final", "final"), inState("final"), inState("final", "live"), inState("final", "next"), inState()];
    expect(startersProgress(starters)).toEqual({ played: 4, live: 1, toPlay: 1 });
  });

  test("reads `4 played · 1 live · 1 to play`, a part at 0 left out", () => {
    expect(progressLine({ played: 4, live: 1, toPlay: 1 })).toBe("4 played · 1 live · 1 to play");
    expect(progressLine({ played: 0, live: 2, toPlay: 5 })).toBe("2 live · 5 to play");
  });

  test("shows under the total during the week, and not once it is final", () => {
    const line = progressLine(startersProgress(POINTS_FIXTURE.starters));
    expectInOrder(text(<PointsPage data={POINTS_FIXTURE} />), [WORDS.average, String(POINTS_FIXTURE.total), "Not final", line, WORDS.highest]);
    const final = POINTS_WEEKS.get(1)!;
    expect(final.final).toBe(true);
    expect(text(<PointsPage data={final} />)).not.toContain(progressLine(startersProgress(final.starters)));
  });
});

test("before anyone has scored, the Average is a dash, not 0", () => {
  expectInOrder(text(<PointsPage data={{ ...POINTS_FIXTURE, average: null }} />), [WORDS.average, NONE, WORDS.highest]);
});

test("no Flop row until a starter has played", () => {
  const noFlop = POINTS_FIXTURE.yourWeek.filter((pick) => pick.label !== "Flop");
  const out = text(<YourWeek picks={noFlop} />);
  expect(out).toContain(PICK_WORDS.Star);
  expect(out).not.toContain(PICK_WORDS.Flop);
});
