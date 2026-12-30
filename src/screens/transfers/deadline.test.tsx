// @vitest-environment node
// spec/12, Pick Team and Transfers (Craig, 8 Dec 2026): when the deadline passes on the open page, the countdown
// turns to the next gameweek's and transfers planned but not confirmed clear (TR-841).
import { expect, test } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import { expectInOrder, html, text } from "../../testing/render";
import { TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";
import { WORDS } from "./words";

const deadline = Date.parse(TRANSFERS_PICTURE.deadline.at);
const planned = "OutDK Siwoo₩11.5mInNS Kingen₩6.5m";

test("passed, the plan clears, the sheet closes, Confirm locks and the countdown is next week's", () => {
  const props = { ...TRANSFERS_PICTURE, reviewing: true, now: () => deadline + MS_PER_MINUTE };
  const out = text(<TransfersPage {...props} />);
  expect(out).not.toContain(planned);
  expect(out).not.toContain(WORDS.sheetTitle);
  expectInOrder(out, [`Deadline ${TRANSFERS_PICTURE.nextDeadline!.local}`, "6d 23h 59m", "Free transfers0", "Cost to confirm0", WORDS.loading, "Review and confirm ›"]);
  expect(html(<TransfersPage {...props} />)).toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
});

test("passed with no next week stored, Confirm says the deadline passed, as Pick Team does (#1077)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} nextDeadline={null} now={() => deadline + MS_PER_MINUTE} />);
  expect(out).toContain(WORDS.passed);
  expect(out).not.toContain(WORDS.loading);
});

test("before it, the plan stands and the countdown runs to this week's", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} reviewing now={() => deadline - MS_PER_MINUTE} />);
  expectInOrder(out, [`Deadline ${TRANSFERS_PICTURE.deadline.local}`, "0h 1m", WORDS.notConfirmed, planned]);
  expect(out).toContain(WORDS.sheetTitle);
  expect(out).not.toContain(WORDS.loading);
});
