import { WON_PER_M } from "../../shared/money";
import { describe, expect, test } from "vitest";
import { bankAfterTransfers, budgetProblems, sellingPrice, teamValue } from "./budget";
import { byPick, chovy, coach, faker, ktCoach, m, player, validSquad } from "./squads.fixture";
import { allPicks, pickKey } from "./squad";

const BUDGET = 100 * WON_PER_M;

/** Every pick of the valid squad at one price, in won. */
function pricesAt(won: number) {
  return byPick(allPicks(validSquad()).map((pick) => [pick, won]));
}

describe("budgetProblems", () => {
  test("a squad within the budget is valid", () => {
    expect(budgetProblems(validSquad(), pricesAt(10 * WON_PER_M), BUDGET)).toEqual([]);
  });

  test("a squad costing more than the budget is refused", () => {
    expect(budgetProblems(validSquad(), pricesAt(12 * WON_PER_M), BUDGET)).toEqual([
      { rule: "overBudget", budget: BUDGET, cost: 108 * WON_PER_M },
    ]);
  });

  test("the coach costs money like a player", () => {
    const prices = pricesAt(10 * WON_PER_M);
    prices.set(pickKey(ktCoach), 21 * WON_PER_M);
    expect(budgetProblems(validSquad(), prices, BUDGET)).toEqual([
      { rule: "overBudget", budget: BUDGET, cost: 101 * WON_PER_M },
    ]);
  });

  test("a coach and a player sharing an id are priced apart", () => {
    const prices = pricesAt(10 * WON_PER_M);
    prices.set(pickKey(player("kt", "kt", "mid")), 50 * WON_PER_M);
    expect(budgetProblems(validSquad(), prices, BUDGET)).toEqual([]);
  });

  test("a stage with the budget off checks no budget", () => {
    expect(budgetProblems(validSquad(), pricesAt(50 * WON_PER_M), null)).toEqual([]);
  });

  test("a knockout's raised budget is just a higher budget", () => {
    expect(budgetProblems(validSquad(), pricesAt(12 * WON_PER_M), 110 * WON_PER_M)).toEqual([]);
  });

  test("a pick with no price is refused, never free", () => {
    const prices = pricesAt(10 * WON_PER_M);
    prices.delete(pickKey(chovy));
    expect(budgetProblems(validSquad(), prices, null)).toEqual([{ rule: "unpriced", pickId: "chovy" }]);
  });
});

describe("sellingPrice (spec/02, Selling)", () => {
  test("half of a rise: Faker bought at ₩15m, now ₩15.4m, sells for ₩15.2m", () => {
    expect(sellingPrice(m(15), m(15.4))).toBe(m(15.2));
  });

  test("each ₩0.2m step up gives ₩0.1m, an odd ₩0.1m of rise rounded down", () => {
    expect(sellingPrice(m(15), m(15.2))).toBe(m(15.1));
    expect(sellingPrice(m(15), m(15.1))).toBe(m(15));
    expect(sellingPrice(m(15), m(15.6))).toBe(m(15.3));
  });

  test("a fall is taken in full: at ₩14.6m he sells for ₩14.6m", () => {
    expect(sellingPrice(m(15), m(14.6))).toBe(m(14.6));
    expect(sellingPrice(m(15), m(15))).toBe(m(15));
  });
});

describe("bankAfterTransfers", () => {
  test("selling pays the selling price, buying costs the new pick's current price", () => {
    // Bought at ₩7.6m, Chovy has risen to ₩9.0m: he sells for ₩8.3m, ₩7.6m and half the ₩1.4m rise.
    const prices = byPick([
      [chovy, m(9)],
      [faker, m(8.5)],
    ]);
    const bank = bankAfterTransfers(m(0.5), [{ out: chovy, in: faker }], prices, byPick([[chovy, m(7.6)]]));
    expect(bank).toBe(m(0.3));
  });

  test("swapping the coach moves the bank like a player", () => {
    const prices = byPick([
      [ktCoach, m(6)],
      [coach("t1"), m(7)],
    ]);
    expect(bankAfterTransfers(0, [{ out: ktCoach, in: coach("t1") }], prices, byPick([[ktCoach, m(6)]]))).toBe(m(-1));
  });

  test("a swap buying an unpriced pick throws rather than treat him as free", () => {
    expect(() => bankAfterTransfers(0, [{ out: chovy, in: ktCoach }], byPick([[chovy, m(6)]]), byPick([[chovy, m(6)]]))).toThrow("No current price for coach:kt.");
  });

  test("a pick out the prices no longer have, as when the season file drops him, sells at what was paid (#1191)", () => {
    expect(bankAfterTransfers(0, [{ out: chovy, in: ktCoach }], byPick([[ktCoach, m(5)]]), byPick([[chovy, m(6)]]))).toBe(m(1));
  });

  test("a pick out with no buying price throws rather than guess one", () => {
    expect(() => bankAfterTransfers(0, [{ out: chovy, in: ktCoach }], byPick([[chovy, m(6)]]), new Map())).toThrow("No buying price for player:chovy.");
  });
});

describe("a team's value, the tie chain's third step (spec/08, Tables)", () => {
  test("its picks at their prices plus the bank, as FPL shows it: nine at ₩10m and ₩1.5m banked is ₩91.5m", () => {
    expect(teamValue(validSquad(), m(1.5), pricesAt(m(10)))).toBe(m(91.5));
  });

  test("with the budget off there is no bank: the picks alone", () => {
    expect(teamValue(validSquad(), null, pricesAt(m(10)))).toBe(m(90));
  });

  test("a pick with no price throws rather than count as free", () => {
    expect(() => teamValue(validSquad(), 0, byPick([[chovy, m(6)]]))).toThrow();
  });
});
