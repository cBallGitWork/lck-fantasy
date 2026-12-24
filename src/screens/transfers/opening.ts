// What Transfers opens with, from its address: a player already sold, or one shown to buy.
import { SQUAD_SLOTS } from "../../rift";
import { EMPTY_PLAN, remove, type Plan, type SquadPlayer } from "./rules";

/** Who the address asks to sell, a slot or a player's id, and to buy, as it gives them. */
export interface Asked {
  sell: unknown;
  buy: unknown;
}

/**
 * `?sell=coach` opens with that slot sold, as the coach card's Sell does; `?sell=faker` with that player's slot
 * sold, as the player card's; `?buy=chovy` with nothing sold, his card shown and the list on his role, as the
 * player card's Buy.
 */
export function opening({ sell, buy }: Asked, squad: SquadPlayer[]): { initialPlan: Plan; picked?: string } {
  const selling = SQUAD_SLOTS.find((slot) => slot === sell) ?? squad.find((p) => p.id === sell)?.slot;
  if (selling) return { initialPlan: remove(squad, EMPTY_PLAN, selling).plan };
  return { initialPlan: EMPTY_PLAN, picked: typeof buy === "string" && !squad.some((p) => p.id === buy) ? buy : undefined };
}
