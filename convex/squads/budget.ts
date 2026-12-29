// Money (spec/02-prices-and-budget.md). Amounts are whole won, so no sum ever rounds; screens show
// them in m (shared/money.ts). The budget and every price are data per competition.
import { WON_PER_M } from "../../shared/money";
import { sum } from "../../shared/sum";
import { allPicks, pickKey, startingPlayers, STARTER_SLOTS, type Pick, type Squad } from "./squad";

/** Current prices in won, keyed by `pickKey`: players and coaches alike (spec/02, Money). */
export type Prices = ReadonlyMap<string, number>;

export type BudgetProblem =
  | { rule: "unpriced"; pickId: string }
  | { rule: "overBudget"; budget: number; cost: number };

export function priceOf(pick: Pick, prices: Prices): number | undefined {
  return prices.get(pickKey(pick));
}

/** What a new squad breaks against the stage's budget; `budget` null means the stage has it off
 *  (spec/10, Stages and their settings). A pick with no price is refused, never counted as free. */
export function budgetProblems(squad: Squad, prices: Prices, budget: number | null): BudgetProblem[] {
  const picks = allPicks(squad);
  const unpriced = picks.filter((pick) => priceOf(pick, prices) === undefined);
  if (unpriced.length > 0) return unpriced.map((pick) => ({ rule: "unpriced", pickId: pick.id }));
  if (budget === null) return [];
  const cost = sum(picks.map((pick) => priceOf(pick, prices)!));
  return cost > budget ? [{ rule: "overBudget", budget, cost }] : [];
}

export interface Transfer {
  out: Pick;
  in: Pick;
}

/** The smallest amount a sale's half rise counts in: ₩0.1m, as money is shown to one decimal. */
export const SALE_UNIT = WON_PER_M / 10;

/** What a pick sells for, as in FPL (spec/02, Selling; Craig, 8 Dec 2026): his buying price plus
 *  half of any rise since, rounded down to ₩0.1m, so each ₩0.2m step up gives ₩0.1m; a fall is taken
 *  in full. Bought at ₩15m, at ₩15.4m he sells for ₩15.2m, and at ₩14.6m for ₩14.6m. */
export function sellingPrice(buyPrice: number, price: number): number {
  if (price <= buyPrice) return price;
  return buyPrice + Math.floor((price - buyPrice) / 2 / SALE_UNIT) * SALE_UNIT;
}

/** A pick out's selling price, from his buying price in `buyPrices` and his current one; with no
 *  current one, as when the season file has dropped him, what was paid (#1191). Throws on a pick with
 *  no buying price. */
export function requireSellingPrice(pick: Pick, prices: Prices, buyPrices: Prices): number {
  const buyPrice = priceOf(pick, buyPrices);
  if (buyPrice === undefined) throw new Error(`No buying price for ${pickKey(pick)}.`);
  return sellingPrice(buyPrice, priceOf(pick, prices) ?? buyPrice);
}

/** A held squad's prices: each pick's current one, or what was paid for a pick the prices no longer
 *  have, as when the season file has dropped him (#1191). */
export function heldPrices(prices: Prices, paid: Prices): Prices {
  return new Map([...paid, ...prices]);
}

/** The money bank after transfers: each pick out sells at his selling price, each pick in costs his
 *  current price. It can fall below zero; whether that is allowed is the caller's rule.
 *  Throws on a pick with no price: a missing price is a data fault, never a free player. */
export function bankAfterTransfers(bank: number, transfers: Transfer[], prices: Prices, buyPrices: Prices): number {
  return transfers.reduce((total, transfer) => total + requireSellingPrice(transfer.out, prices, buyPrices) - requirePrice(transfer.in, prices), bank);
}

/** What a squad's picks cost together at `prices`. Throws on a pick with no price. */
export function squadCost(squad: Squad, prices: Prices): number {
  return sum(allPicks(squad).map((pick) => requirePrice(pick, prices)));
}

/** The highest-priced starting player, never the coach, the first in slot order, top to flex, on a tie
 *  (spec/04, spec/09); `except` is a player id left out. Undefined with nobody to choose from. */
export function priciestStarter(squad: Squad, prices: Prices, except?: string): Pick | undefined {
  const starters = STARTER_SLOTS.flatMap((slot) => squad.starters.filter((starter) => starter.slot === slot));
  return startingPlayers({ ...squad, starters })
    .filter((pick) => pick.id !== except)
    .reduce<Pick | undefined>((best, pick) => (best === undefined || requirePrice(pick, prices) > requirePrice(best, prices) ? pick : best), undefined);
}

/** A team's value as FPL shows it: its picks at `prices` plus its bank, none with the budget off: the
 *  tie chain's third step, the lower ranking higher (spec/08, Tables). Throws on a pick with no price. */
export function teamValue(squad: Squad, bank: number | null, prices: Prices): number {
  return squadCost(squad, prices) + (bank ?? 0);
}

/** Each pick of `squad` bought at `prices`, keyed by `pickKey`: a squad bought whole, as at sign-up. */
export function buyPricesAt(squad: Squad, prices: Prices): Map<string, number> {
  return new Map(allPicks(squad).map((pick) => [pickKey(pick), requirePrice(pick, prices)]));
}

/** A pick's price for a tie the dearer pick wins: one with no price left, as when the season file has
 *  dropped him, ranks below every priced pick (#1191). */
export const tiePrice = (pick: Pick, prices: Prices): number => priceOf(pick, prices) ?? 0;

/** A pick's current price; throws when the price list doesn't know it, rather than count it as free. */
export function requirePrice(pick: Pick, prices: Prices): number {
  const price = priceOf(pick, prices);
  if (price === undefined) throw new Error(`No current price for ${pickKey(pick)}.`);
  return price;
}
