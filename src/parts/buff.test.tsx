// @vitest-environment node
import { expect, test } from "vitest";
import { html, press, text } from "../testing/render";
import { ALREADY_UNLIMITED, BuffCard, BuffKey, type BuffState } from ".";

test("a buff shows its name, what it does as its hover, its state and its key, never a count (plate.md, A buff)", () => {
  const buff = (state: BuffState) => <BuffCard effect="doubleCaptain" name="Double Captain" does="A second Captain" state={state} />;
  expect(text(buff({ kind: "available" }))).toBe("Double CaptainAvailablePlay");
  expect(text(buff({ kind: "on" }))).toBe("Double CaptainOn this weekCancel");
  expect(text(buff({ kind: "unavailable" }))).toBe("Double CaptainUnavailable");
  expect(text(buff({ kind: "played", week: 3 }))).toBe("Double CaptainPlayed Week 3");
  expect(html(buff({ kind: "available" }))).toMatch(/class="buff-icon buff-icon--captain buff-card__icon".*role="tooltip"[^>]*>A second Captain</);
});

test("a buff's icon is its own colour while it can be played or is on, and grey once played or off this week (Craig, 1 Jan 2027)", () => {
  const drawn = (state: BuffState) => [html(<BuffCard effect="limitless" name="Limitless" does="" state={state} />), html(BuffKey({ effect: "limitless", name: "Limitless", line: "", info: "", state, onPlay: () => {} }))];
  for (const state of [{ kind: "available" }, { kind: "on" }] as const) for (const out of drawn(state)) expect(out).toMatch(/class="buff-icon buff-icon--limitless buff-/);
  for (const state of [{ kind: "played", week: 3 }, { kind: "unavailable" }] as const) for (const out of drawn(state)) expect(out).toContain("buff-icon--limitless buff-icon--off");
});

test("a buff as one row says its name, its one line and Play; on, played or unavailable it has no Play and no Cancel and says where it stands in one short line (approved/transfers/, What binds 20)", () => {
  const pressed: string[] = [];
  const remake = (state: BuffState) => BuffKey({ effect: "freeTransfers", name: "Remake", line: "Unlimited transfers", info: "What it does", state, onPlay: () => pressed.push("play") });
  expect(text(remake({ kind: "available" }))).toBe("Remake Unlimited transfersiPlay");
  press(remake({ kind: "available" }), "Play Remake", 1);
  press(remake({ kind: "available" }), "Play Remake", 2);
  expect(pressed).toEqual(["play"]);
  expect(text(remake({ kind: "on" }))).toBe("Remake On this weeki");
  expect(text(remake({ kind: "played", week: 3 }))).toBe("Remake Played Week 3i");
  expect(text(remake({ kind: "unavailable", why: ALREADY_UNLIMITED }))).toBe("Remake Already unlimitedi");
  expect(text(remake({ kind: "unavailable", why: "Limitless on" }))).toBe("Remake One buff a weeki");
  for (const state of [{ kind: "on" }, { kind: "played", week: 3 }, { kind: "unavailable" }] as const) expect(html(remake(state))).not.toMatch(/Play Remake|Cancel/);
});

test("a double-click plays a buff once: its second click, landing on Cancel, is ignored (spec/06-buffs.md:18; SQ-812)", () => {
  const pressed: string[] = [];
  const buff = (state: BuffState) =>
    BuffCard({ effect: "doubleCaptain", name: "Double Captain", does: "", state, onPlay: () => pressed.push("play"), onCancel: () => pressed.push("cancel") });
  press(buff({ kind: "available" }), "Play Double Captain", 1);
  press(buff({ kind: "on" }), "Cancel Double Captain", 2);
  expect(pressed).toEqual(["play"]);
  press(buff({ kind: "on" }), "Cancel Double Captain", 0);
  expect(pressed).toEqual(["play", "cancel"]);
});
