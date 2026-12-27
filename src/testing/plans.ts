import { PLAYERS, RULES, SQUAD } from "../screens/transfers/fixtures";
import { add, EMPTY_PLAN, remove, type Plan } from "../screens/transfers/rules";
import type { SquadSlot } from "../rift";

// A Transfers plan taken through steps for a test, on the picture's squad and list.

/** One of the list. */
export const named = (name: string) => PLAYERS.find((p) => p.name === name)!;
/** One of the nine. */
export const mine = (name: string) => SQUAD.find((p) => p.name === name)!;
/** Removes each slot in turn, from no changes. */
export const removed = (...slots: SquadSlot[]) => slots.reduce((plan, slot) => remove(SQUAD, plan, slot).plan, EMPTY_PLAN);
/** Adds each player in turn. */
export const bought = (plan: Plan, ...who: string[]) => who.reduce((p, name) => add(SQUAD, p, named(name), RULES).plan, plan);
