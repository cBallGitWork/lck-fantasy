// The nine after the plan, by role: how the views group them, and how the squad is arranged on confirm
// (the squad rule, Craig 16 Nov 2026: at least one of each role, any role for any role past that).

import { arrangeByRole } from "../../../convex/squads/squadAfterTransfers";
import type { Pick } from "../../../convex/squads/squad";
import { BENCH_SLOTS, LINEUP_ORDER, PERSON_ROLES, RIFT_SLOT_OF, SQUAD_SLOTS, STARTER_SLOT_OF, type Mark, type PersonRole, type SquadSlot } from "../../rift";
import { inSlot, isMade, moves, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./rules";

/** One of the nine as the views draw him: his slot, who holds it (the sold one while empty), and whether it is empty. */
export interface SlotHolder {
  slot: SquadSlot;
  player: ListPlayer;
  empty: boolean;
  mark?: Mark;
}

/** A role and those of the nine who play it. */
export interface RoleGroup {
  role: PersonRole;
  holders: SlotHolder[];
}

/** The nine grouped by role, the coach last; inside a role, the one in its own slot first, then squad order. */
export function byRole(squad: SquadPlayer[], plan: Plan): RoleGroup[] {
  const nine = SQUAD_SLOTS.map((slot): SlotHolder => {
    const now = inSlot(squad, plan, slot);
    const before = outOf(squad, slot);
    return { slot, player: now ?? before, empty: now === null, mark: now?.id === before.id ? before.mark : undefined };
  });
  const own = (h: SlotHolder) => (h.slot === h.player.role ? 0 : 1);
  return PERSON_ROLES.map((role) => ({ role, holders: nine.filter((h) => h.player.role === role).sort((a, b) => own(a) - own(b)) })).filter((g) => g.holders.length > 0);
}

/** The squad after the transfers, arranged by role as the server saves it (convex/squads/squadAfterTransfers.ts; spec/03). */
export function arrange(squad: SquadPlayer[], plan: Plan): Record<SquadSlot, ListPlayer> {
  const playerOf = new Map<Pick, ListPlayer>();
  const pickOf = (player: ListPlayer): Pick => {
    const pick = { id: player.id, teamId: player.team, role: STARTER_SLOT_OF[player.role] };
    playerOf.set(pick, player);
    return pick;
  };
  const transfers = moves(squad, plan).map((move) => {
    if (!isMade(move)) throw new Error("Transfers: arrange needs every slot filled");
    return { out: pickOf(move.out), in: pickOf(move.in) };
  });
  const before = {
    starters: LINEUP_ORDER.map((slot) => ({ slot: STARTER_SLOT_OF[slot], pick: pickOf(outOf(squad, slot)) })),
    bench: BENCH_SLOTS.map((slot) => pickOf(outOf(squad, slot))),
  };
  const after = arrangeByRole(before, transfers);
  return Object.fromEntries([
    ...after.starters.map(({ slot, pick }) => [RIFT_SLOT_OF[slot], playerOf.get(pick)]),
    ...after.bench.map((pick, i) => [BENCH_SLOTS[i], playerOf.get(pick)]),
  ]) as Record<SquadSlot, ListPlayer>;
}

/** The arranged nine by id, as a confirm hands them over. */
export const lineupIds = (squad: SquadPlayer[], plan: Plan) =>
  Object.fromEntries(Object.entries(arrange(squad, plan)).map(([slot, p]) => [slot, p.id])) as Record<SquadSlot, string>;
