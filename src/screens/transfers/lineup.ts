// The nine after the plan: who holds each slot as the page draws them, and how the squad is arranged on confirm
// (the squad rule, Craig 16 Nov 2026: at least one of each role, any role for any role past that).

import { arrangeByRole } from "../../../convex/squads/squadAfterTransfers";
import type { Pick } from "../../../convex/squads/squad";
import { BENCH_SLOTS, LINEUP_ORDER, RIFT_SLOT_OF, SQUAD_SLOTS, STARTER_SLOT_OF, type Mark, type SquadSlot } from "../../rift";
import { inSlot, isMade, moves, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./plan";

/** One of the nine as the views draw him: his slot, who holds it (the sold one while empty), and whether it is empty. */
export interface SlotHolder {
  slot: SquadSlot;
  player: ListPlayer;
  empty: boolean;
  mark?: Mark;
}

/** The nine by slot, as the page draws them (approved/transfers/, What binds 1): a bought player's C is not his, so only one who stayed keeps his mark. */
export function holdersOf(squad: SquadPlayer[], plan: Plan): Record<SquadSlot, SlotHolder> {
  const holder = (slot: SquadSlot): SlotHolder => {
    const now = inSlot(squad, plan, slot);
    const before = outOf(squad, slot);
    return { slot, player: now ?? before, empty: now === null, mark: now?.id === before.id ? before.mark : undefined };
  };
  return Object.fromEntries(SQUAD_SLOTS.map((slot) => [slot, holder(slot)])) as Record<SquadSlot, SlotHolder>;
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

/** A sold Captain and who takes his C. */
export interface CaptainMove {
  from: ListPlayer;
  to: ListPlayer;
}

/** Who takes the C of each Captain the plan sells: whoever starts in his slot once the squad is arranged (spec/04). */
export function captainMoves(squad: SquadPlayer[], plan: Plan): CaptainMove[] {
  const after = arrange(squad, plan);
  const kept = new Set(Object.values(after).map((p) => p.id));
  return squad.filter((p) => p.mark && !kept.has(p.id)).map((p) => ({ from: p, to: after[p.slot] }));
}

/** The arranged nine by id, as a confirm hands them over. */
export const lineupIds = (squad: SquadPlayer[], plan: Plan) =>
  Object.fromEntries(Object.entries(arrange(squad, plan)).map(([slot, p]) => [slot, p.id])) as Record<SquadSlot, string>;
