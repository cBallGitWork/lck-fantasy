// @vitest-environment node
// Pick Team's 18 Nov 2026 states (spec/01, The squad; spec/12, Pick Team and Transfers): a swap
// from the bench, Make Captain on starters only, and the bar's count.
import { expect, test } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { PICK_TEAM_STATES, SAVED_TEAM } from "./fixtures";
import { changeCount, type PickState } from "./model";
import { NONE_TAPPED, run, SLOTS_SWAP, view } from "./pick-team.setup";

/** Each of the nine slots' state after a tap, in the page's order: the seven starters, then the bench. */
const slots = (state: PickState) => (html(view(state)).match(/class="starter-slot starter-slot--short[^"]*"/g) ?? []).map((slot) => slot.match(/starter-slot--(tapped|swap|lowered)/)?.[1]);

test("a swap can start from the bench: tap Bdd, then Faker framed with the swap mark, and they trade places (spec/01)", () => {
  const tapped = run(NONE_TAPPED, { type: "select", id: "bdd" });
  expect(html(view(tapped))).toMatch(/starter-slot--swap(?:(?!class="starter-slot ).)*Faker(?:(?!class="starter-slot ).)*aria-label="Can swap"/);
  const s = run(tapped, { type: "select", id: "faker" });
  expect([s.draft.slots.mid, s.draft.slots.bench1, s.draft.captain, s.selected]).toEqual(["bdd", "faker", "bdd", undefined]);
  expect(changeCount(s.saved, s.draft)).toBe(1);
});

test("mid-swap, slot by slot (What binds 5): the tapped slot framed, those he can swap with framed with the swap mark, the rest lowered", () => {
  // Faker tapped: Bdd, the bench Mid, the one he can swap with (spec/01).
  expect(slots(PICK_TEAM_STATES.slots)).toEqual(["lowered", "lowered", "tapped", "lowered", "lowered", "lowered", "lowered", "swap", "lowered"]);
  // A bench player tapped frames the other, and the two swap order (spec/01); Canyon, the starter of his role, and the Flex too.
  expect(slots({ ...PICK_TEAM_STATES.slots, selected: "cuzz" })).toEqual(["lowered", "swap", "lowered", "lowered", "lowered", "swap", "lowered", "swap", "tapped"]);
  // A frame means tapped or can swap, nothing else: with nobody tapped no slot wears a state.
  expect(slots(NONE_TAPPED)).toEqual(Array(9).fill(undefined));
});

test("mid-swap: Siwoo, the Flex, tapped; Zeus and both bench players carry the swap mark; Double Captain unsaved counts", () => {
  const out = html(view(SLOTS_SWAP));
  expect(slots(SLOTS_SWAP)).toEqual(["swap", "lowered", "lowered", "lowered", "lowered", "tapped", "lowered", "swap", "swap"]);
  expect(out.match(/aria-label="Can swap"/g)).toHaveLength(3);
  expectInOrder(text(view(SLOTS_SWAP)), ["1 change", "Save team", "Reset"]);
  expect(out).not.toMatch(/main-action__key[^"]*"[^>]*disabled/);
});

test("Make Captain shows only on a starter: a bench player's card has none; one not starting this week can be Captain, his card saying so", () => {
  const bench = text(view({ ...NONE_TAPPED, selected: "bdd" }));
  expect(bench).toContain("Full card ›");
  expect(bench).not.toContain("Make Captain");
  expect(run(NONE_TAPPED, { type: "makeCaptain", id: "bdd" }).draft.captain).toBe("faker");
  const siwoo = run({ ...NONE_TAPPED, selected: "siwoo" }, { type: "makeCaptain", id: "siwoo" });
  expect(siwoo.draft.captain).toBe("siwoo");
  expectInOrder(text(view(siwoo)), ["DK Siwoo", "Flex · Top", "Not starting Wed", "Last 3 series", "CCaptain"]);
});

test("the bar counts each swap, new Captain and buff as one; anything put back as saved counts none (spec/12)", () => {
  // Canyon to the bench, Ruler made Captain, Double Captain: 3 changes.
  const s = run(NONE_TAPPED, { type: "select", id: "canyon" }, { type: "select", id: "cuzz" }, { type: "makeCaptain", id: "ruler" }, { type: "playBuff", buff: "doubleCaptain" });
  expect(changeCount(s.saved, s.draft, s.landed)).toBe(3);
  expect(text(view(s))).toContain("3 changes");
  // Each put back: the swap undone, the C back on Faker, the buff cancelled.
  const back = run(s, { type: "select", id: "cuzz" }, { type: "select", id: "canyon" }, { type: "makeCaptain", id: "faker" }, { type: "cancelBuff" });
  expect(back.draft).toEqual(SAVED_TEAM);
  expect(changeCount(back.saved, back.draft)).toBe(0);
  expect(text(view(back))).toContain("No changes");
});
