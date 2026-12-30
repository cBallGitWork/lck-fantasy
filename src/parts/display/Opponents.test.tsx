// @vitest-environment node
// Who a team plays, the one way every row of players says it (approved/transfers/, What binds 2; spec/12, Fixture difficulty).
import { expect, test } from "vitest";
import { NONE } from "..";
import { cssFile, cssRule } from "../../testing/css";
import { html, text } from "../../testing/render";
import { Difficulty, Opponents, RatedWeek } from "./Opponents";

test("a series is its day, v and the other side, then how it ended; the next follows a dot, and a week with none is a dash", () => {
  expect(text(<Opponents series={[{ day: "Wed", opponent: "DK", end: "W 2–0" }, { day: "Sat", opponent: "NS", end: "8:00am" }]} />)).toBe("Wed v DK W 2–0 · Sat v NS 8:00am");
  expect(text(<Opponents series={[{ day: "Wed", opponent: "DK" }]} />)).toBe("Wed v DK");
  expect(text(<Opponents series={[]} />)).toBe(NONE);
});

test("a rating is its number, said as difficulty, on a fill of its own from 1 to 5; 5 is the solid one", () => {
  expect(html(<Difficulty rating={5} />)).toBe('<span class="difficulty num difficulty--5" role="img" aria-label="difficulty 5">5</span>');
  const css = cssFile(import.meta.dirname, "Opponents.css");
  expect(cssRule(css, ".difficulty--5")).toContain("background: var(--ink);");
});

test("a week ahead has each opponent with how hard he is; one with no rating yet has none, and a week off is a dash", () => {
  expect(text(<RatedWeek series={[{ opponent: "GEN" }, { opponent: "BRO" }]} ratings={{ GEN: 5, BRO: 1 }} />)).toBe("GEN5BRO1");
  const unrated = html(<RatedWeek series={[{ opponent: "GEN" }]} ratings={{}} />);
  expect(unrated).not.toContain("difficulty");
  expect(text(<RatedWeek series={[]} ratings={{}} />)).toBe(NONE);
});
