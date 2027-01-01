// @vitest-environment node
import { describe, test } from "vitest";
import { expectInOrder, text } from "../../testing/render";
import { TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";

/** The picture's week with transfers unlimited: a split's first window (spec/03). */
const UNLIMITED = { ...TRANSFERS_PICTURE, rules: { ...TRANSFERS_PICTURE.rules, unlimited: true } };

describe("an unlimited week (spec/03, Knockouts; TR-408)", () => {
  test("the money reads Unlimited and Cost 0, with a swap waiting", () => {
    const out = text(<TransfersPage {...UNLIMITED} />);
    expectInOrder(out, ["Budget₩5.5m", "Free transfersUnlimited", "Cost to confirm0", "Review 1 transfer ›", "OutDK Siwoo₩11.5mInNS Kingen₩6.5m"]);
  });

  test("the confirm window says no cost, and Unlimited", () => {
    expectInOrder(text(<TransfersPage {...UNLIMITED} reviewing />), ["Confirm your transfers", "CostNo cost", "Free transfersUnlimited"]);
  });

  test("a regular week still shows the count and the −6", () => {
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} />), ["Free transfers0", "Cost to confirm−6 pts", "Review 1 transfer ›", "OutDK Siwoo₩11.5mInNS Kingen₩6.5m"]);
  });
});
