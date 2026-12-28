// The list of who to buy: who is on it, its first sort, and the role it opens on.

import { firstSort, listed, SQUAD_SLOTS, type ListFacts, type ListFilters, type PersonRole } from "../../rift";
import { inSlot, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./plan";

/** A player as the list shows him: a figure he has none of yet is null. */
export const factsOf = ({ id, name, team, role, priceWon, stats, nationality }: ListPlayer): ListFacts => ({
  key: id,
  name,
  team,
  role,
  priceWon,
  points: stats?.points ?? null,
  ownedPct: stats?.ownedPct ?? null,
  ...(nationality !== undefined && { nationality }),
});

/** The list with nothing filtered, best points first. */
export const NO_FILTERS: ListFilters = { role: null, search: "", team: null, sort: "points" };

/** The list as it opens: on `role`, by points, or by price while no player has any yet, as the front door's (spec/09). */
export const firstFilters = (players: readonly ListPlayer[], role: PersonRole | null): ListFilters => ({ ...NO_FILTERS, role, sort: firstSort(players.map((p) => factsOf(p).points)) });

/** The role the list opens on: the sold player's once someone is sold, All roles before (approved/transfers/, What binds 9). */
export const roleFilterFor = (squad: SquadPlayer[], plan: Plan): PersonRole | null => (plan.replacing ? outOf(squad, plan.replacing).role : null);

/** The list: everyone not standing in the squad who matches the filters. None is greyed: a buy that can't be made is refused when tried, with why (Craig, 16 Nov 2026). */
export function listRows(squad: SquadPlayer[], plan: Plan, players: ListPlayer[], filters: ListFilters): ListPlayer[] {
  const inSquad = new Set(SQUAD_SLOTS.map((s) => inSlot(squad, plan, s)?.id));
  return listed(
    players.filter((p) => !inSquad.has(p.id)),
    filters,
    factsOf,
  );
}
