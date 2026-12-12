// @vitest-environment node
// Home's week panel before and after the week's first points (spec/12, Points and Home; Craig, 8 and 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { NONE } from "../../parts";
import { expectInOrder, html, text } from "../../testing/render";
import { HOME_IDLE } from "./fixtures";
import { WeekPanel } from "./side";
import { FACT_WORD, WORDS } from "./words";

describe("the week panel", () => {
  test("before Week 1 is final, no star or flop row", () => {
    const out = text(<WeekPanel week={{ ...HOME_IDLE.week, starFlop: undefined }} />);
    expect(out).not.toContain(FACT_WORD.star);
    expect(out).not.toContain(FACT_WORD.flop);
  });

  test("before anyone has scored, the Average is a dash, not 0", () => {
    expectInOrder(text(<WeekPanel week={{ ...HOME_IDLE.week, average: null }} />), [WORDS.average, NONE, WORDS.highest]);
  });

  test("Highest opens that manager's team for the week", () => {
    const { highestBy, week } = HOME_IDLE.week;
    // The router writes the week as JSON in the query: `?week=%223%22` reads back as Week 3.
    expect(html(<WeekPanel week={HOME_IDLE.week} />)).toContain(`href="/manager/${highestBy}?week=%22${week}%22"`);
  });
});
