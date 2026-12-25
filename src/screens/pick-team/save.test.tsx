// @vitest-environment node
// Save team: what the save bar says after a save, and a second press doing nothing.
import { expect, test } from "vitest";
import { text } from "../../testing/render";
import { PICK_TEAM_STATES } from "./fixtures";
import { canSave, changeCount, pickNews, type PickState } from "./model";
import { playerOf, run, view } from "./pick-team.setup";

/** What leads the save bar, before its key. */
const panel = (state: PickState) => text(view(state)).match(/(No changes|Saved|\d+ changes?)Save team/)?.[1];

// The QA case: Double Captain played, Siwoo swapped with Bdd, then Save team double-clicked.
const changed = run(PICK_TEAM_STATES.pick, { type: "playBuff", buff: "doubleCaptain" }, { type: "select", id: "siwoo" }, { type: "select", id: "bdd" });
const once = run(changed, { type: "save" });

test("a save says Saved in the save bar, where No changes would stand, until the draft next changes", () => {
  expect(changeCount(changed.saved, changed.draft, changed.landed)).toBe(2);
  expect(panel(changed)).toBe("2 changes");
  expect(panel(once)).toBe("Saved");
  expect(panel(run(once, { type: "select", id: "zeus" }))).toBe("Saved");
  expect(panel(run(once, { type: "makeCaptain", id: "zeus" }))).toBe("1 change");
  expect(panel(run(once, { type: "makeCaptain", id: "zeus" }, { type: "reset" }))).toBe("No changes");
  expect(panel(PICK_TEAM_STATES.pick)).toBe("No changes");
});

test("a second press, as a double-click gives, saves nothing and says nothing", () => {
  expect(canSave(once)).toBe(false);
  expect(run(once, { type: "save" })).toBe(once);
  const nameOf = (id: string) => playerOf(id).name;
  expect(pickNews({ type: "save" }, once, once, nameOf)).toBeUndefined();
});
