// @vitest-environment node
import { describe, test } from "vitest";
import { expectInOrder, text } from "../../testing/render";
import { TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";

/** The picture's week with transfers unlimited: a split's first window (spec/03). */
const UNLIMITED = { ...TRANSFERS_PICTURE, rules: { ...TRANSFERS_PICTURE.rules, unlimited: true } };

describe("an unlimited week (spec/03, Knockouts; TR-408)", () => {
  test("the money reads Unlimited and Cost 0, and the draft's transfer carries no −6", () => {
    const out = text(<TransfersPage {...UNLIMITED} />);
    expectInOrder(out, ["Bank₩5.5m", "Free transfersUnlimited", "Cost to confirm0", "Your transfers", "DK Siwoo₩11.5m→NS Kingen₩6.5mConfirmed"]);
  });

  test("the confirm sheet reads Unlimited and no cost", () => {
    expectInOrder(text(<TransfersPage {...UNLIMITED} reviewing />), ["Free transfers usedUnlimited", "CostNo cost"]);
  });

  test("a regular week still shows the count and the −6", () => {
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} />), ["Free transfers0", "Cost to confirm−6 pts", "DK Siwoo₩11.5m→NS Kingen₩6.5m−6 ptsConfirmed"]);
  });
});
