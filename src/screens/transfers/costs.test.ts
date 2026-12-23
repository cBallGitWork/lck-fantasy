// @vitest-environment node
import { describe, expect, test } from "vitest";
import { HIT_POINTS, WEEK4_FREE_TRANSFERS } from "../../fixtures/week3";
import { formatWon } from "../../parts";
import { removed } from "../../testing/plans";
import { bankNow, freeLeft, freeShown, freeUsed, hitOf, pendingHit } from "./costs";
import { CONFIRMS, PICTURE_PLAN, RULES, SQUAD } from "./fixtures";

describe("the head's figures", () => {
  test("the picture's one transfer, past no free ones, costs −6 and leaves ₩5.5m in the bank", () => {
    expect(pendingHit(RULES, 1)).toBe(6);
    expect(freeLeft(RULES, 1)).toBe(0);
    expect(freeUsed(RULES, 1)).toBe(0);
    expect(formatWon(bankNow(SQUAD, PICTURE_PLAN, RULES.bank)!)).toBe("₩5.5m");
  });

  test("the week's free transfers, Home's figure, are spent by the confirms: two free, then one at the hit", () => {
    expect(WEEK4_FREE_TRANSFERS).toBe(2);
    expect(CONFIRMS.map((c) => [c.moves.length, c.hit])).toEqual([
      [1, HIT_POINTS],
      [2, 0],
    ]);
    expect(RULES.freeTransfers).toBe(0);
  });

  test("free transfers cover what they can and the rest cost the hit each", () => {
    const rules = { ...RULES, freeTransfers: 1 };
    expect([pendingHit(rules, 1), freeLeft(rules, 1), freeUsed(rules, 1)]).toEqual([0, 0, 1]);
    expect([pendingHit(rules, 3), freeLeft(rules, 0), freeUsed(rules, 3)]).toEqual([12, 1, 1]);
  });

  test("in an unlimited week 3 transfers show Unlimited and cost 0, the free ones kept (spec/03, Knockouts; TR-408)", () => {
    const rules = { ...RULES, freeTransfers: 1, unlimited: true };
    expect([freeShown(rules, freeLeft(rules, 3)), freeShown(rules, freeUsed(rules, 3)), pendingHit(rules, 3)]).toEqual(["Unlimited", "Unlimited", 0]);
    expect([0, 1, 2].map((i) => hitOf(rules, i))).toEqual([0, 0, 0]);
    expect(freeLeft(rules, 3)).toBe(1);
  });

  test("in a regular week the count and the −6 are unchanged", () => {
    const rules = { ...RULES, freeTransfers: 1 };
    expect([freeShown(rules, freeLeft(rules, 2)), pendingHit(rules, 2), hitOf(rules, 1)]).toEqual([0, HIT_POINTS, HIT_POINTS]);
  });

  test("a sale with no buy yet puts his price in the bank", () => {
    expect(formatWon(bankNow(SQUAD, removed("flex"), RULES.bank)!)).toBe("₩12.0m");
  });

  test("each transfer made now is free while free ones are left, then costs the hit", () => {
    const rules = { ...RULES, freeTransfers: 1 };
    expect([hitOf(rules, 0), hitOf(rules, 1)]).toEqual([0, HIT_POINTS]);
  });
});
