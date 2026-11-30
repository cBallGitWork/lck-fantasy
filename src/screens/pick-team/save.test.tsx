// @vitest-environment node
// Save team: what the panel says after a save, and a second press doing nothing.
import { expect, test } from "vitest";
import { text } from "../../testing/render";
import { PICK_TEAM_DATA, PICK_TEAM_STATES, type PickPlayer } from "./fixtures";
import { canSave, changeCount, pickNews, pickReducer, type PickAction, type PickState } from "./rules";
import { PickTeamView } from "./PickTeamView";

const reduce = pickReducer(
  (id) => (PICK_TEAM_DATA.players[id] as PickPlayer).role,
  (id) => (PICK_TEAM_DATA.players[id] as PickPlayer).priceM,
);
const run = (state: PickState, ...actions: PickAction[]) => actions.reduce(reduce, state);
const panel = (state: PickState) =>
  text(<PickTeamView data={PICK_TEAM_DATA} state={state} dispatch={() => {}} />).match(/(No changes|Saved|\d+ changes?)Reset/)?.[1];

// The QA case: Bench Boost played, Siwoo swapped with Bdd, then Save team double-clicked.
const changed = run(PICK_TEAM_STATES.rift, { type: "playBuff", buff: "benchBoost" }, { type: "select", id: "siwoo" }, { type: "select", id: "bdd" });
const once = run(changed, { type: "save" });

test("a save says Saved in the panel, where No changes would stand, until the draft next changes", () => {
  expect(changeCount(changed.saved, changed.draft)).toBe(2);
  expect(panel(changed)).toBe("2 changes");
  expect(panel(once)).toBe("Saved");
  expect(panel(run(once, { type: "select", id: "zeus" }, { type: "view", view: "cards" }))).toBe("Saved");
  expect(panel(run(once, { type: "makeCaptain", id: "ruler" }))).toBe("1 change");
  expect(panel(run(once, { type: "makeCaptain", id: "ruler" }, { type: "reset" }))).toBe("No changes");
  expect(panel(PICK_TEAM_STATES.rift)).toBe("No changes");
});

test("a second press, as a double-click gives, saves nothing and says nothing", () => {
  expect(canSave(once)).toBe(false);
  expect(run(once, { type: "save" })).toBe(once);
  const nameOf = (id: string) => (PICK_TEAM_DATA.players[id] as PickPlayer).name;
  expect(pickNews({ type: "save" }, once, once, nameOf)).toBeUndefined();
});
