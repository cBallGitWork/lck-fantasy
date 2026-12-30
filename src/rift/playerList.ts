// A list of players to pick from: what a row shows, what it filters and sorts by. Transfers' and the front door's alike.
import type { PlayerNews } from "../parts";
import type { PersonRole } from "./roles";
import { highestFirst } from "./sort";
import type { SortKey } from "./words";

/** What the list sorts by: its columns' heads. */
export type ListSort = SortKey;

/** The list's filters: a role and a team (null for all), a search, a sort. */
export interface ListFilters {
  role: PersonRole | null;
  search: string;
  team: string | null;
  sort: ListSort;
}

/** A player as his row shows him; a figure he has none of yet is null. */
export interface ListFacts {
  key: string;
  /** The id the server keeps him by, where it isn't the key. */
  id?: string;
  name: string;
  team: string;
  role: PersonRole;
  priceWon: number;
  points: number | null;
  ownedPct: number | null;
  /** An admin's flag on him, while it stands (spec/12, News). */
  news?: PlayerNews;
  /** An LEC player's country, for his flag; none for a coach or an LCK player (spec/16, Flags). */
  nationality?: string;
}

const SORT_VALUE: Record<ListSort, (p: ListFacts) => number | null> = {
  points: (p) => p.points,
  price: (p) => p.priceWon,
  owned: (p) => p.ownedPct,
};

/** The players a filter shows, highest first by its sort; one with no figure yet last. */
export function listed<P>(players: readonly P[], filters: ListFilters, factsOf: (player: P) => ListFacts): P[] {
  const search = filters.search.trim().toLowerCase();
  const value = SORT_VALUE[filters.sort];
  return players
    .filter((player) => {
      const { role, team, name } = factsOf(player);
      return (filters.role === null || role === filters.role) && (filters.team === null || team === filters.team) && name.toLowerCase().includes(search);
    })
    .sort(highestFirst((player) => value(factsOf(player))));
}
