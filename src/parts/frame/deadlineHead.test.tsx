// @vitest-environment node
// The head Pick Team and Transfers share (approved/pick-team/, What binds 1 and 14; approved/transfers/, What binds 19).
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, text } from "../../testing/render";
import { Backdrop, DeadlineDue, DeadlineHead } from "..";

const sheet = cssFile(import.meta.dirname, "DeadlineHead.css");
const phone = sheet.slice(sheet.indexOf("@media (max-width: 600px)"));
const head = <DeadlineHead title="Transfers" week="Week 4" local="Wed 7:45am" countdown="9h 45m" />;

test("reads the page's name, the week, what the page stands beside them, then Deadline, its time and the countdown", () => {
  const out = text(
    <DeadlineHead title="Transfers" week="Week 4" local="Wed 7:45am" countdown="9h 45m">
      <a href="/price-changes">Price changes ›</a>
    </DeadlineHead>,
  );
  expectInOrder(out, ["Transfers", "Week 4", "Price changes ›", "Deadline Wed 7:45am", "9h 45m"]);
  expect(html(head)).toContain('<h1 class="deadline-head__title">Transfers</h1>');
});

test("the countdown is said once in words, its figures drawn apart for the eye only", () => {
  const out = html(head);
  expect(out).toContain('<span class="unseen">9h 45m</span>');
  expect(out.match(/aria-hidden="true">\d+<small>[hm]<\/small>/g)).toHaveLength(2);
});

test("with no countdown left it draws none, and the deadline stays", () => {
  const out = html(<DeadlineHead title="Transfers" week="Week 4" local="Wed 7:45am" countdown="" />);
  expect(out).not.toContain("deadline-due__count");
  expect(out).toContain("deadline-due__when");
});

test("a countdown with days in it steps down on a phone, and again on the narrowest, so it stays inside the window", () => {
  expect(html(<DeadlineHead title="Transfers" week="Week 4" local="Wed 7:45am" countdown="3d 19h 35m" />)).toContain("deadline-head__due-count--long");
  expect(html(head)).not.toContain("deadline-head__due-count--long");
  expect(cssRule(phone, ".deadline-head .deadline-head__due-count--long")).toContain("font-size: var(--size-lead);");
  expect(cssRule(phone, ".deadline-head--wide .deadline-head__due-count.deadline-head__due-count")).toContain("font-size: clamp(var(--size-lead), calc((100vw - var(--m-phone-narrow)) * 999), var(--size-mark));");
});

test("wide puts the countdown under the name on a phone, the dated deadline at its left, at a size both fit", () => {
  expect(html(<DeadlineHead title="Transfers" week="Week 4" local="Wed 7:45am" countdown="9h 45m" wide />)).toContain('class="deadline-head deadline-head--wide"');
  expect(html(head)).toContain('class="deadline-head"');
  expect(cssRule(phone, ".deadline-head--wide")).toMatch(/"title week"\s*"deadline count"/);
  expect(cssRule(phone, ".deadline-head--wide .deadline-head__due-count.deadline-head__due-count")).toContain("var(--size-mark)");
});

test("a head too long for a narrow window's one line wraps, the deadline under the name", () => {
  const narrow = sheet.slice(sheet.indexOf("@media (max-width: 1240px)"), sheet.indexOf("@media (max-width: 1000px)"));
  expect(cssRule(narrow, ".deadline-head")).toContain("flex-wrap: wrap;");
});

test("its right side is a part of its own: the page's class on the box, its backdrop first, then the word, the time and the countdown", () => {
  const due = html(
    <DeadlineDue className="stats__scene" local="Wed 7:45am" countdown="9h 45m">
      <Backdrop className="stats__backdrop" />
    </DeadlineDue>,
  );
  expect(due).toMatch(/^<div class="deadline-due stats__scene">/);
  expectInOrder(due, ["stats__backdrop", ">Deadline</span>", '<span class="time">Wed 7:45am</span>', 'class="deadline-due__count display-face stats__scene-count num"']);
  const alone = html(<DeadlineDue className="stats__scene" label="Split 1 is over" countdown="" />);
  expect(alone).toBe('<div class="deadline-due stats__scene"><p class="deadline-due__when stats__scene-when"><b class="deadline-due__over stats__scene-over">Split 1 is over</b></p></div>');
});
