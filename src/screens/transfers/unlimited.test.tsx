// @vitest-environment node
import { describe, test } from "vitest";
import { expectInOrder, text } from "../../testing/render";
import { TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";

/** The picture's week with transfers unlimited: a split's first window or a knockout week (spec/03). */
const UNLIMITED = { ...TRANSFERS_PICTURE, rules: { ...TRANSFERS_PICTURE.rules, unlimited: true } };

describe("an unlimited week (spec/03, Knockouts; TR-408)", () => {
  test("Your transfers reads Unlimited and Cost 0, and the draft's transfer carries no −6", () => {
    const out = text(<TransfersPage {...UNLIMITED} />);
    expectInOrder(out, ["Your transfers", "Free transfersUnlimited", "Cost0", "Budget₩5.5m", "Siwoo ₩11.5m → Kingen ₩6.5mReset"]);
  });

  test("the confirm sheet reads Unlimited and no cost", () => {
    expectInOrder(text(<TransfersPage {...UNLIMITED} reviewing />), ["Free transfers usedUnlimited", "CostNo cost"]);
  });

  test("a regular week still shows the count and the −6", () => {
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} />), ["Free transfers0", "Cost−6 pts", "Siwoo ₩11.5m → Kingen ₩6.5m−6 ptsReset"]);
  });
});
