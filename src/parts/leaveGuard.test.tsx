// @vitest-environment node
// spec/12, Pick Team and Transfers; Settings (Craig, 8 and 9 Dec 2026): leaving with changes not saved asks first (SQ-803, AC-812, AC-813).
import { expect, test } from "vitest";
import { noop, text } from "../testing/render";
import { blocksMove, LeaveGuard, LeaveSheet, leavesPage } from "./controls/LeaveGuard";
import { LEAVE_WORDS } from "./words";

test("the sheet asks Leave without saving?, with Stay and Leave", () => {
  const out = text(<LeaveSheet onStay={noop} onLeave={noop} />);
  expect(out).toContain(LEAVE_WORDS.title);
  expect(out.indexOf(LEAVE_WORDS.stay)).toBeLessThan(out.lastIndexOf(LEAVE_WORDS.leave));
});

test("a new page is leaving; a new query on the same page isn't", () => {
  expect(leavesPage("/pick-team", "/transfers")).toBe(true);
  expect(leavesPage("/pick-team", "/pick-team")).toBe(false);
});

test("the guard stops a move off the page only with changes not saved", () => {
  expect(blocksMove(true, false, "/settings", "/")).toBe(true);
  expect(blocksMove(false, false, "/settings", "/")).toBe(false);
  expect(blocksMove(true, false, "/pick-team", "/pick-team")).toBe(false);
});

// Settings' Sign out → Leave has asked already: the move it starts isn't asked about a second time.
test("a move the page let go itself isn't stopped", () => {
  expect(blocksMove(true, true, "/settings", "/")).toBe(false);
});

test("the guard draws nothing until a move is stopped", () => {
  expect(text(<LeaveGuard unsaved />)).toBe("");
  expect(text(<LeaveGuard unsaved={false} />)).toBe("");
});
