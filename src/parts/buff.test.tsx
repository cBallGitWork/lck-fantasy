// @vitest-environment node
import { expect, test } from "vitest";
import { html, press, text } from "../testing/render";
import { BuffCard, type BuffState } from ".";

test("a buff shows its name, what it does as its hover, its state and its key, never a count (plate.md, A buff)", () => {
  const buff = (state: BuffState) => <BuffCard effect="doubleCaptain" name="Double Captain" does="A second Captain" state={state} />;
  expect(text(buff({ kind: "available" }))).toBe("Double CaptainAvailablePlay");
  expect(text(buff({ kind: "on" }))).toBe("Double CaptainOn this weekCancel");
  expect(text(buff({ kind: "unavailable" }))).toBe("Double CaptainUnavailable");
  expect(text(buff({ kind: "played", week: 3 }))).toBe("Double CaptainPlayed Week 3");
  expect(html(buff({ kind: "available" }))).toMatch(/class="buff-icon buff-card__icon".*role="tooltip"[^>]*>A second Captain</);
});

test("a buff that stays has no Cancel once on, and an unavailable one can say why", () => {
  const remake = (state: BuffState) => <BuffCard effect="freeTransfers" name="Remake" does="" state={state} stays />;
  expect(text(remake({ kind: "on" }))).toBe("RemakeOn this week");
  expect(text(remake({ kind: "available" }))).toBe("RemakeAvailablePlay");
  expect(text(remake({ kind: "unavailable", why: "already unlimited" }))).toBe("RemakeUnavailable, already unlimited");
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
