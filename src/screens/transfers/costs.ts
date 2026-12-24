// What the transfers made now cost: the free ones used and left, the hits, and the bank.

import { moves, type ListPlayer, type Plan, type SquadPlayer, type TransferRules } from "./rules";
import { WORDS } from "./words";

/** Free transfers left: an unlimited week uses none. */
export function freeLeft(rules: TransferRules, made: number): number {
  return rules.unlimited ? rules.freeTransfers : Math.max(0, rules.freeTransfers - made);
}

/** The free transfers the transfers made now use. */
export const freeUsed = (rules: TransferRules, made: number) => Math.min(rules.freeTransfers, made);

/** A free-transfer figure as the page shows it: `Unlimited` in an unlimited week, as FPL, else the count. */
export const freeShown = (rules: TransferRules, count: number) => (rules.unlimited ? WORDS.unlimited : count);

/** The points the transfers made now cost: each past the free ones, none in an unlimited week. */
export function pendingHit(rules: TransferRules, made: number): number {
  return rules.unlimited ? 0 : Math.max(0, made - rules.freeTransfers) * rules.hitPoints;
}

/** The points the `i`th transfer made now costs: none in an unlimited week or while free ones are left, then the hit. */
export const hitOf = (rules: TransferRules, i: number) => (rules.unlimited || i < rules.freeTransfers ? 0 : rules.hitPoints);

/** The bank after some moves: every sale in, every buy out; none with the budget off. */
export const bankAfter = (made: readonly { out: ListPlayer; in: ListPlayer | null }[], bank: number | null) =>
  bank === null ? null : made.reduce((sum, m) => sum + m.out.priceWon - (m.in?.priceWon ?? 0), bank);

/** The bank now. Below zero while over the budget. */
export const bankNow = (squad: SquadPlayer[], plan: Plan, bank: number | null) => bankAfter(moves(squad, plan), bank);
