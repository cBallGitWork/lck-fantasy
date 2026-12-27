// @vitest-environment node
// spec/12, Pick Team (Craig, 8 Dec 2026): when the deadline passes on the open page, the countdown turns to the
// next gameweek's and Save goes off for the locked week, without a reload (SQ-840).
import { expect, test } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import { html, noop, text } from "../../testing/render";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./fixtures";
import { PickTeamPage } from "./PickTeamPage";
import { PickTeamView } from "./PickTeamView";
import { reduce } from "./pick-team.setup";
import { WORDS } from "./words";

const deadline = Date.parse(PICK_TEAM_DATA.deadline.at);
// Ruler made Captain and not saved.
const changed = reduce(PICK_TEAM_STATES.pick, { type: "makeCaptain", id: "ruler" });
const page = (now: number) => <PickTeamPage data={PICK_TEAM_DATA} initial={changed} now={() => now} />;
const saveKey = /<button[^>]*>Save team/;

test("passed, Save is off with its reason and the countdown is next week's", () => {
  const out = text(page(deadline + MS_PER_MINUTE));
  expect(out).toContain(`Deadline ${PICK_TEAM_DATA.nextDeadline?.local}6d 23h 59m`);
  expect(out).toContain(WORDS.locked);
  expect(html(page(deadline + MS_PER_MINUTE)).match(saveKey)?.[0]).toContain('disabled=""');
});

test("before it, Save is on and the countdown runs to this week's", () => {
  const out = text(page(deadline - MS_PER_MINUTE));
  expect(out).toContain(`Deadline ${PICK_TEAM_DATA.deadline.local}0h 1m`);
  // The countdown's figures stand big, each with its unit, the words unseen beside them.
  expect(html(page(deadline - MS_PER_MINUTE))).toContain('<span class="unseen">0h 1m</span><span aria-hidden="true">0<small>h</small></span><span aria-hidden="true">1<small>m</small></span>');
  expect(out).not.toContain(WORDS.locked);
  expect(html(page(deadline - MS_PER_MINUTE)).match(saveKey)?.[0]).not.toContain('disabled=""');
});

test("a refused save says why in the save bar, as a warning, and Save stays on", () => {
  const why = "Not saved. The deadline has passed.";
  const view = (refused?: string) => html(<PickTeamView data={PICK_TEAM_DATA} state={changed} dispatch={noop} refused={refused} />);
  expect(view(why)).toMatch(new RegExp(`<p class="warning save-bar__refused" role="alert">.*${why}`));
  expect(view(why).match(saveKey)?.[0]).not.toContain('disabled=""');
  expect(view()).not.toContain("save-bar__refused");
});
