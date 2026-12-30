// Confirming the transfers: what stops it, the week's confirms, and the week after one.

import { teamFull } from "../../parts";
import { SQUAD_SLOTS, type SquadSlot } from "../../rift";
import { bankAfter, bankNow, freeLeft, pendingHit } from "./costs";
import { emptySlots, inSlot, transfersMade, type ListPlayer, type Plan, type SquadPlayer, type TransferRules } from "./plan";
import { toBuy, WORDS } from "./words";

/** A team the nine would hold more of than the cap, as a kept player's move can leave them (spec/01, The coach). */
function teamOverCap(squad: SquadPlayer[], plan: Plan, cap: number): string | undefined {
  const counts = new Map<string, number>();
  for (const slot of SQUAD_SLOTS) {
    const team = inSlot(squad, plan, slot)?.team;
    if (team !== undefined) counts.set(team, (counts.get(team) ?? 0) + 1);
  }
  return [...counts].find(([, count]) => count > cap)?.[0];
}

/** Why Review and confirm is off: players still to buy, a team over the cap, nothing to confirm, or over the budget. */
export function reviewBlock(squad: SquadPlayer[], plan: Plan, rules: TransferRules): string | undefined {
  const empty = emptySlots(plan);
  if (empty > 0) return toBuy(empty);
  const over = teamOverCap(squad, plan, rules.teamCap);
  if (over !== undefined) return teamFull(rules.teamCap, over);
  if (transfersMade(squad, plan) === 0) return WORDS.noChanges;
  if ((bankNow(squad, plan, rules.bank) ?? 0) < 0) return WORDS.overBudget;
  return undefined;
}

/** A player in a confirm's line: his name and the team he was with. */
export interface Moved {
  /** His page id, which his cake goes by (`Cake`). */
  id: string;
  name: string;
  team: string;
}

/** Him as a confirm's line names him. */
const movedOf = ({ id, name, team }: Moved): Moved => ({ id, name, team });

/** One confirm this week: when, who went out and came in, and its hit (0 is free). */
export interface Confirm {
  id: string;
  /** When it was made, an ISO instant: what orders the week's confirms. */
  at: string;
  /** `Tue 9:10pm`: `at` in the manager's zone. */
  local: string;
  moves: { out: Moved; in: Moved }[];
  hit: number;
  /** Made before Limitless was played, in the squad that comes back: it has no Undo while Limitless is on (spec/06). */
  keeps?: true;
  /** Flol's fix at the deadline, of a squad over the cap as it dropped (spec/03): no transfers, so no Undo and no count. */
  flol?: true;
}

/** The week's confirms newest first by when each was made, whatever order they came in (approved/transfers/, What binds 5). */
export const newestFirst = (confirms: Confirm[]) => [...confirms].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

/** The manager's own confirms, Flol's fix left out: the week's transfers, and what Undo can take back. */
export const ownConfirms = (confirms: Confirm[]) => confirms.filter((c) => !c.flol);

/** The week after a confirm: the nine as arranged, the bank and free transfers left, and the line Confirmed lists. */
interface AfterConfirm {
  squad: SquadPlayer[];
  rules: TransferRules;
  moves: Confirm["moves"];
  hit: number;
}

/**
 * A confirm applied, as the page hands it over: each transfer by id and the nine by slot. A player kept
 * keeps his C; a sold Captain's C goes to whoever starts in his slot once the squad is arranged
 * (spec/04, Selling the Captain); one bought comes at his list price. Free transfers and the bank are
 * what is left.
 */
export function confirmTransfers(
  squad: SquadPlayer[],
  players: ListPlayer[],
  rules: TransferRules,
  transfers: { out: string; in: string }[],
  lineup: Record<SquadSlot, string>,
): AfterConfirm {
  /** The squad's own over the list's copy, which has no C. */
  const kept = new Set(squad.map((p) => p.id));
  const byId = new Map<string, ListPlayer>([...players, ...squad].map((p) => [p.id, p]));
  const find = (id: string) => {
    const p = byId.get(id);
    if (!p) throw new Error(`Transfers: no player ${id}`);
    return p;
  };
  const pairs = transfers.map((t) => ({ out: find(t.out), in: find(t.in) }));
  const soldIds = new Set(transfers.map((t) => t.out));
  const passed = new Map(squad.filter((p) => p.mark && soldIds.has(p.id)).map((p) => [p.slot, p.mark]));
  return {
    squad: SQUAD_SLOTS.map((slot) => {
      const found = find(lineup[slot]);
      const p: SquadPlayer = { ...found, slot, ...(!kept.has(found.id) && { bought: { paidWon: found.priceWon, nowWon: found.priceWon } }) };
      return p.mark || !passed.has(slot) ? p : { ...p, mark: passed.get(slot) };
    }),
    rules: { ...rules, freeTransfers: freeLeft(rules, pairs.length), bank: bankAfter(pairs, rules.bank) },
    moves: pairs.map((m) => ({ out: movedOf(m.out), in: movedOf(m.in) })),
    hit: pendingHit(rules, pairs.length),
  };
}
