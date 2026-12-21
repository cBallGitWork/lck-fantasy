// @vitest-environment node
// spec/12, Pick Team (Craig, 8 Dec 2026): when the deadline passes on the open page, the countdown turns to the
// next gameweek's and Save goes off for the locked week, without a reload (SQ-840).
import { expect, test } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import { html, text } from "../../testing/render";
import { PICK_TEAM_DATA, PICK_TEAM_STATES, type PickPlayer } from "./fixtures";
import { pickReducer } from "./model";
import { PickTeamPage } from "./PickTeam";
import { WORDS } from "./words";

const deadline = Date.parse(PICK_TEAM_DATA.deadline.at);
const player = (id: string) => PICK_TEAM_DATA.players[id] as PickPlayer;
const reduce = pickReducer(
  (id) => player(id).role,
  (id) => player(id).priceM,
);
// Ruler made Captain and not saved.
const changed = reduce(PICK_TEAM_STATES.rift, { type: "makeCaptain", id: "ruler" });
const page = (now: number) => <PickTeamPage data={PICK_TEAM_DATA} initial={changed} now={() => now} />;
const saveKey = /<button[^>]*>Save team/;

test("passed, Save is off with its reason and the countdown is next week's", () => {
  const out = text(page(deadline + MS_PER_MINUTE));
  expect(out).toContain(`Deadline ${PICK_TEAM_DATA.nextDeadline.local} 6d 23h 59m`);
  expect(out).toContain(WORDS.locked);
  expect(html(page(deadline + MS_PER_MINUTE)).match(saveKey)?.[0]).toContain('disabled=""');
});

test("before it, Save is on and the countdown runs to this week's", () => {
  const out = text(page(deadline - MS_PER_MINUTE));
  expect(out).toContain(`Deadline ${PICK_TEAM_DATA.deadline.local} 0h 1m`);
  expect(out).not.toContain(WORDS.locked);
  expect(html(page(deadline - MS_PER_MINUTE)).match(saveKey)?.[0]).not.toContain('disabled=""');
});
