// @vitest-environment node
// Double Captain on Pick Team (spec/04, The armband; Craig, 19 Nov 2026): the second C lands on the
// priciest starter who isn't Captain, `Make 2nd Captain` moves it, cancelling takes it off, and the
// bar counts playing it once and moving it once more.
import { expect, test } from "vitest";
import { DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { expectInOrder, hovers, html, text } from "../../testing/render";
import { SAVED_TEAM } from "./fixtures";
import { changeCount, DOUBLE_CAPTAIN, landingOf, pickNews, type PickAction, type PickState } from "./model";
import { NONE_TAPPED, playerOf, reduce, run, view } from "./pick-team.setup";

const count = (s: PickState) => changeCount(s.saved, s.draft, s.landed);
const PLAY: PickAction = { type: "playBuff", buff: DOUBLE_CAPTAIN };
/** Faker is Captain; Double Captain on, its second C on Ruler, the priciest starter after him (₩16.0m). */
const PLAYED = run(NONE_TAPPED, PLAY);

test("playing Double Captain puts the second C at once on the priciest starter who isn't Captain, never the coach", () => {
  expect([PLAYED.draft.captain, PLAYED.draft.secondCaptain]).toEqual(["faker", "ruler"]);
  expect(count(PLAYED)).toBe(1);
  expect(text(view(PLAYED))).toContain("1 change");
  // Both wear C by their names.
  expect(html(view(PLAYED)).match(/class="captain-mark captain-mark--fact"/g)).toHaveLength(2);
  expect(text(view(PLAYED))).toContain("MidT1 FakerC");
  expect(text(view(PLAYED))).toContain("BotGEN RulerC21/01 v BRO · 23/01 v T1");
  // Save is never blocked for it.
  expect(html(view(PLAYED))).not.toMatch(/main-action__key[^"]*"[^>]*disabled/);
});

test("while it is on, both Cs hover ×2, whoever is tapped (spec/12, Words: ×2 under Double Captain)", () => {
  for (const state of [PLAYED, { ...PLAYED, selected: "canyon" }]) {
    const out = hovers(html(view(state)));
    expect(out.filter(([word]) => word === "C")).toEqual([
      ["C", `Scores ×${DOUBLE_CAPTAIN_MULTIPLIER} this week`],
      ["C", `Scores ×${DOUBLE_CAPTAIN_MULTIPLIER} this week`],
    ]);
  }
});

test("two starters at the same price: the second C lands on the first in the broadcast's order", () => {
  const level = (id: string) => (id === "zeus" || id === "ruler" ? 16 : playerOf(id).priceM);
  expect(landingOf(SAVED_TEAM, level)).toBe("zeus");
});

test("while it is on, every other starter's card shows Make 2nd Captain; the Captain's, the bench's and the coach's don't", () => {
  expectInOrder(text(view({ ...PLAYED, selected: "canyon" })), ["Canyon", "Make Captain", "Make 2nd Captain", "Full card ›"]);
  // On the second Captain it is a state, as Captain is on the first: the C and the words, never a key.
  expectInOrder(text(view({ ...PLAYED, selected: "ruler" })), ["Ruler", "Make Captain", "C2nd Captain", "Full card ›"]);
  expect(html(view({ ...PLAYED, selected: "ruler" }))).toContain('<span class="captain-state"><span class="captain-mark captain-mark--state" aria-hidden="true">C</span>2nd Captain</span>');
  expect(html(view({ ...PLAYED, selected: "ruler" }))).not.toMatch(/<button[^>]*>[^<]*2nd Captain/);
  for (const id of ["faker", "bdd", "kkoma"]) expect(text(view({ ...PLAYED, selected: id }))).not.toContain("2nd Captain");
  // With no Double Captain, nobody's card has it.
  expect(text(view({ ...NONE_TAPPED, selected: "canyon" }))).not.toContain("2nd Captain");
});

test("Make 2nd Captain moves the second C and counts one more; never onto the Captain, the coach or the bench, nor without the buff", () => {
  const moved = run(PLAYED, { type: "makeSecondCaptain", id: "canyon" });
  expect([moved.draft.captain, moved.draft.secondCaptain]).toEqual(["faker", "canyon"]);
  expect(count(moved)).toBe(2);
  // Put back where it landed, it counts none of its own.
  expect(count(run(moved, { type: "makeSecondCaptain", id: "ruler" }))).toBe(1);
  for (const id of ["faker", "kkoma", "bdd"]) expect(run(PLAYED, { type: "makeSecondCaptain", id }).draft).toBe(PLAYED.draft);
  expect(run(NONE_TAPPED, { type: "makeSecondCaptain", id: "canyon" }).draft).toBe(SAVED_TEAM);
});

test("Make Captain still moves the first C; on the second Captain the two trade, so both still wear C", () => {
  expect(run(PLAYED, { type: "makeCaptain", id: "canyon" }).draft).toMatchObject({ captain: "canyon", secondCaptain: "ruler" });
  expect(run(PLAYED, { type: "makeCaptain", id: "ruler" }).draft).toMatchObject({ captain: "ruler", secondCaptain: "faker" });
});

test("F21: Make Captain and Make 2nd Captain let go of him, so the next tap opens that player's card and swaps nobody", () => {
  for (const type of ["makeCaptain", "makeSecondCaptain"] as const) {
    // Siwoo, the Flex, could swap with Zeus.
    const marked = run({ ...PLAYED, selected: "zeus" }, { type, id: "zeus" });
    expect(marked.selected).toBeUndefined();
    const next = run(marked, { type: "select", id: "siwoo" });
    expect(next.selected).toBe("siwoo");
    expect(next.draft.slots).toEqual(SAVED_TEAM.slots);
  }
});

test("benching the second Captain hands his C to the player coming on, as the Captain's", () => {
  const moved = run(PLAYED, { type: "makeSecondCaptain", id: "canyon" }, { type: "select", id: "canyon" }, { type: "select", id: "cuzz" });
  expect([moved.draft.slots.jng, moved.draft.secondCaptain]).toEqual(["cuzz", "cuzz"]);
  // Playing, the move, the swap; the swap hands the C on, so no more.
  expect(count(moved)).toBe(3);
});

test("cancelling takes the second C off and the first Captain keeps his; Reset drops both; Save keeps it", () => {
  const cancelled = run(PLAYED, { type: "makeSecondCaptain", id: "canyon" }, { type: "cancelBuff" });
  expect(cancelled.draft).toEqual(SAVED_TEAM);
  expect(cancelled.draft).not.toHaveProperty("secondCaptain");
  expect(count(cancelled)).toBe(0);
  expect(run(PLAYED, { type: "reset" }).draft).toBe(SAVED_TEAM);
  const saved = run(PLAYED, { type: "save" });
  expect(saved.saved).toMatchObject({ buff: DOUBLE_CAPTAIN, captain: "faker", secondCaptain: "ruler" });
  expect(count(saved)).toBe(0);
  // Once saved, moving the second C counts one; cancelling the buff counts one.
  expect(count(run(saved, { type: "makeSecondCaptain", id: "zeus" }))).toBe(1);
  expect(count(run(saved, { type: "cancelBuff" }))).toBe(1);
});

test("the live region names the second Captain when the buff lands his C and when the key moves it", () => {
  const news = (action: PickAction, state: PickState) => pickNews(action, state, reduce(state, action), (id) => playerOf(id).name);
  expect(news(PLAY, NONE_TAPPED)).toBe("Ruler is your 2nd Captain");
  expect(news({ type: "makeSecondCaptain", id: "canyon" }, PLAYED)).toBe("Canyon is your 2nd Captain");
  expect(news({ type: "makeSecondCaptain", id: "ruler" }, PLAYED)).toBeUndefined();
  expect(news({ type: "playBuff", buff: "benchBoost" }, NONE_TAPPED)).toBeUndefined();
});
