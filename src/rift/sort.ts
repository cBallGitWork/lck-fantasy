// How a list of players to pick from is sorted, the front door's and Transfers' alike.
import type { SortKey } from "./words";

/** The list's first sort, from every player's points: Points, or Price while any has none yet (spec/09, Craig 10 Dec 2026). */
export const firstSort = (points: readonly (number | null)[]): SortKey => (points.includes(null) ? "price" : "points");

/** Highest first by a figure; one with none yet last. */
export const highestFirst =
  <T>(figure: (one: T) => number | null) =>
  (a: T, b: T): number => {
    const [x, y] = [figure(a) ?? -Infinity, figure(b) ?? -Infinity];
    return x === y ? 0 : y - x;
  };
