// @vitest-environment node
// A manager's Points, History and Transfers on a phone: every figure is on the page with no sideways scroll (approved/profile/).
import { expect, test, vi } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { PROFILE } from "./fixtures";
import { Profile } from "./index";

vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true, useWrapped: () => true }));

const page = (tab: "Points" | "History" | "Transfers", draw = text) => draw(<Profile data={PROFILE} account="Baron Steal FC" initialTab={tab} />);

test("a swap is two lines, who came in under who went out, with the points gained", () => {
  expectInOrder(page("Transfers"), ["Slot", "Out → In", "Pts gained", "Week 3", "Top", "T1 Doran", "₩13.0m", "→", "GEN Kiin", "₩13.5m", "+1"]);
});

test("a History week keeps its other figures on a line under its row, those it has none of left out", () => {
  const out = page("History");
  expectInOrder(out, ["Week", "Pts", "Total", "Overall rank", "Week 3", "92", "314", "21,804", "Double Captain", "Transfers 5", "Cost −18", "Budget ₩0.5m", "Value ₩100.9m"]);
  expectInOrder(out, ["Week 1", "Week rank 34,786", "Budget ₩2.5m"]);
  expect(out.match(/Cost/g)).toHaveLength(1);
});

test("her team is the lineup's own rows, as Points' on a phone, each a link to his card: the Captain's sum and Live on his role's line, each series with how it ended", () => {
  const markup = page("Points", html);
  expect(markup.match(/class="profile__row"/g)).toHaveLength(9);
  expect(markup.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(markup).toMatch(/<a class="profile__row" href="\/coach\/kkoma"/);
  expectInOrder(page("Points"), ["Top", "GEN Kiin", "13/01", "KT", "W 2–0", "Support", "T1 Keria", "7 × 2", "Live", "1–0", "Bench", "KT Bdd", "Didn't play", "KT Cuzz"]);
});

test("with no transfers to show, the tab says so and when a week's show, never bare heads", () => {
  const out = text(<Profile data={{ ...PROFILE, transfers: [] }} account="Baron Steal FC" initialTab="Transfers" />);
  expectInOrder(out, ["No transfers yet", "A week's transfers show after its deadline."]);
  expect(out).not.toContain("Pts gained");
});
