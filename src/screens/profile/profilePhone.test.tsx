// @vitest-environment node
// A manager's History and Transfers on a phone: every figure is on the page with no sideways scroll (approved/profile/).
import { expect, test, vi } from "vitest";
import { expectInOrder, text } from "../../testing/render";
import { PROFILE } from "./fixtures";
import { Profile } from "./index";

vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true, useWrapped: () => true }));

const page = (tab: "History" | "Transfers") => text(<Profile data={PROFILE} account="Baron Steal FC" initialTab={tab} />);

test("a swap is two lines, who came in under who went out, with the points gained", () => {
  expectInOrder(page("Transfers"), ["Slot", "Out → In", "Pts", "Week 3", "Top", "T1 Doran", "₩13.0m", "→", "GEN Kiin", "₩13.5m", "+1"]);
});

test("a History week keeps its other figures on a line under its row, those it has none of left out", () => {
  const out = page("History");
  expectInOrder(out, ["Week", "Pts", "Total", "Overall rank", "Week 3", "92", "314", "21,804", "Double Captain", "Transfers 5", "Cost −18", "Budget ₩0.5m", "Value ₩100.9m"]);
  expectInOrder(out, ["Week 1", "Week rank 34,786", "Budget ₩2.5m"]);
  expect(out.match(/Cost/g)).toHaveLength(1);
});
