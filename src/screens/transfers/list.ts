// The list of who to buy: who is on it, its first sort, and the role it opens on.

import { TRANSFERS_SEARCH } from "../../paths";
import { firstSort, listed, PERSON_ROLES, SORT_CHOICES, type ListFacts, type ListFilters, type PersonRole } from "../../rift";
import { inSlot, outOf, roleNeeded, type ListPlayer, type Plan, type SquadPlayer, type TransferRules } from "./plan";

/** A player as the list shows him: a figure he has none of yet is null. */
export const factsOf = ({ id, name, team, role, priceWon, stats, news, nationality }: ListPlayer): ListFacts => ({
  key: id,
  name,
  team,
  role,
  priceWon,
  points: stats?.points ?? null,
  ownedPct: stats?.ownedPct ?? null,
  ...(news !== undefined && { news }),
  ...(nationality !== undefined && { nationality }),
});

/** The list with nothing filtered, best points first. */
export const NO_FILTERS: ListFilters = { role: null, search: "", team: null, sort: "points" };

/** The list as it opens: on `role`, by points, or by price while no player has any yet, as the front door's (spec/09). */
export const firstFilters = (players: readonly ListPlayer[], role: PersonRole | null): ListFilters => ({ ...NO_FILTERS, role, sort: firstSort(players.map((p) => factsOf(p).points)) });

/** The role the list opens on: once someone is sold the role the squad is left without, else his own; All roles for the Flex, which takes any, and before a sale (approved/transfers/, What binds 11). */
export const roleFilterFor = (squad: SquadPlayer[], plan: Plan, minPerRole: TransferRules["minPerRole"]): PersonRole | null =>
  plan.replacing ? (roleNeeded(squad, plan, plan.replacing, minPerRole) ?? (plan.replacing === "flex" ? null : outOf(squad, plan.replacing).role)) : null;

/** All roles or all teams in the address: written out where the list opens on one, as `?buy=chovy` opens it on Mid. */
export const ALL_IN_SEARCH = "all";

/** The filters as the address's search (`TRANSFERS_SEARCH`): only what differs from `opensOn`, so a bare `/transfers` stays bare. */
export function filtersSearch(filters: ListFilters, opensOn: ListFilters): Record<string, string> {
  const changed = (Object.keys(TRANSFERS_SEARCH) as (keyof ListFilters)[]).filter((key) => filters[key] !== opensOn[key]);
  return Object.fromEntries(changed.map((key) => [TRANSFERS_SEARCH[key], filters[key] ?? ALL_IN_SEARCH]));
}

/**
 * The filters as an address's search left them: each value the list has, else as it opens (`opensOn`). A stale or
 * hand-typed value opens that filter's default, unlogged, as Stats' (`statsFromSearch`): the address is the manager's.
 */
export function filtersFromSearch(search: Record<string, unknown>, opensOn: ListFilters, teams: readonly string[]): ListFilters {
  // The router reads `?find=12` as a number and `?team=T1` as a string.
  const read = (key: keyof ListFilters) => {
    const value = search[TRANSFERS_SEARCH[key]];
    return typeof value === "number" || typeof value === "string" ? String(value) : undefined;
  };
  /** One of `values`, or null for all, else as the list opens. */
  const among = <K extends "role" | "team">(values: readonly NonNullable<ListFilters[K]>[], key: K): ListFilters[K] =>
    read(key) === ALL_IN_SEARCH ? null : (values.find((v) => v === read(key)) ?? opensOn[key]);
  return {
    role: among(PERSON_ROLES, "role"),
    team: among(teams, "team"),
    search: read("search") ?? opensOn.search,
    sort: SORT_CHOICES.find((c) => c.value === read("sort"))?.value ?? opensOn.sort,
  };
}

/** The sold player the list is replacing: he stands over it with his `Put back`. */
export const leaving = (squad: SquadPlayer[], plan: Plan): SquadPlayer | undefined =>
  plan.replacing && inSlot(squad, plan, plan.replacing) === null ? outOf(squad, plan.replacing) : undefined;

/** The list: everyone who matches the filters, your own in their place (Craig, 31 Dec 2026), but the one who stands over it (`leaving`). A buy that can't be made is refused when tried, with why (Craig, 16 Nov 2026). */
export function listRows(squad: SquadPlayer[], plan: Plan, players: ListPlayer[], filters: ListFilters): ListPlayer[] {
  const out = leaving(squad, plan);
  return listed(
    players.filter((p) => p.id !== out?.id),
    filters,
    factsOf,
  );
}
