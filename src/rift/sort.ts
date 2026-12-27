// How a list of players to pick from is sorted, the front door's and Transfers' alike.
import type { SortKey } from "./words";

/** The list's first sort, from every player's points: Points, as the front door's picture draws it, or Price while
 *  nobody has any yet, before the season's first game (spec/09, Craig 10 Dec 2026; #678). A player with none yet,
 *  such as a sub who hasn't played, sorts last. */
export const firstSort = (points: readonly (number | null)[]): SortKey => (points.every((one) => one === null) ? "price" : "points");

/** Highest first by a figure; one with none yet last. */
export const highestFirst =
  <T>(figure: (one: T) => number | null) =>
  (a: T, b: T): number => {
    const [x, y] = [figure(a) ?? -Infinity, figure(b) ?? -Infinity];
    return x === y ? 0 : y - x;
  };
