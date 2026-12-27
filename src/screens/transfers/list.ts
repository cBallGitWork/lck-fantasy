// The list of who to buy: its filters, its sort, and the role it opens on.

import { firstSort, highestFirst, SQUAD_SLOTS, type PersonRole, type SortKey } from "../../rift";
import { inSlot, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./rules";

/** The list's no-filter value, for role and team alike. */
export const ALL = "all";
export type RoleFilter = PersonRole | typeof ALL;

/** What the list sorts by: the shared sorts, and form, which its columns add. */
export type ListSort = SortKey | "form";

export interface ListFilters {
  role: RoleFilter;
  search: string;
  team: string | typeof ALL;
  sort: ListSort;
}

/** The list with nothing filtered, best points first. */
export const NO_FILTERS: ListFilters = { role: ALL, search: "", team: ALL, sort: "points" };

const SORT_VALUE: Record<ListSort, (p: ListPlayer) => number | null> = {
  points: (p) => p.stats?.points ?? null,
  price: (p) => p.priceWon,
  form: (p) => p.stats?.form ?? null,
  owned: (p) => p.stats?.ownedPct ?? null,
};

/** The list as it opens: on `role`, by points, or by price while no player has any yet, as the front door's (spec/09). */
export const firstFilters = (players: readonly ListPlayer[], role: RoleFilter): ListFilters => ({ ...NO_FILTERS, role, sort: firstSort(players.map(SORT_VALUE.points)) });

/** The role tab the list opens on: the sold player's role once someone is sold, All roles before (approved/transfers/, What binds 9). */
export const roleFilterFor = (squad: SquadPlayer[], plan: Plan): RoleFilter => (plan.replacing ? outOf(squad, plan.replacing).role : ALL);

/**
 * The list: everyone not standing in the squad who matches the filters, best first by the sort, one with no figure yet last. None is
 * greyed: a buy that can't be made is refused when tried, with why (Craig, 16 Nov 2026).
 */
export function listRows(squad: SquadPlayer[], plan: Plan, players: ListPlayer[], filters: ListFilters): ListPlayer[] {
  const inSquad = new Set(SQUAD_SLOTS.map((s) => inSlot(squad, plan, s)?.id));
  const query = filters.search.trim().toLowerCase();
  const value = SORT_VALUE[filters.sort];
  return players
    .filter((p) => !inSquad.has(p.id))
    .filter((p) => filters.role === ALL || p.role === filters.role)
    .filter((p) => filters.team === ALL || p.team === filters.team)
    .filter((p) => p.name.toLowerCase().includes(query))
    .sort(highestFirst(value));
}
