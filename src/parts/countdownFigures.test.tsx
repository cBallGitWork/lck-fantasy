// @vitest-environment node
// The countdown drawn large, one way on every page (#548): its days while there are any, `3d 19h 35m`.
import { expect, test } from "vitest";
import { DAY_AND_THREE_HOURS, expectDaysIn, html } from "../testing/render";
import { CountdownFigures } from "./display/CountdownFigures";
import { countdownText } from "./text/time";

test("27 hours reads with its days, and its page may step them down", () => {
  const out = html(<CountdownFigures words={countdownText(DAY_AND_THREE_HOURS)} className="page__count" />);
  expectDaysIn(out);
  expect(out).toContain('class="page__count num page__count--long"');
});

test("under a day it is hours and minutes, and with no words nothing", () => {
  expect(html(<CountdownFigures words="9h 45m" className="page__count" />)).toMatch(/^<p class="page__count num"><span class="unseen">9h 45m<\/span><span aria-hidden="true">9<small>h/);
  expect(html(<CountdownFigures words="" className="page__count" />)).toBe("");
});

test("a two-digit hour with no days takes the page's --wide size; one digit, or days, doesn't", () => {
  const draw = (words: string) => html(<CountdownFigures words={words} className="home__count" />);
  expect(draw("16h 45m")).toContain("home__count--wide");
  for (const words of ["6h 45m", "3d 19h 35m"]) expect(draw(words)).not.toContain("--wide");
});
