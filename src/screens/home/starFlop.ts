// Last week's star and flop, the same pair for every manager (spec/12, Home).

import { pickStarAndFlop } from "../../../convex/gameweeks/starAndFlop";

/** One player or coach's final week: his points and effective ownership, in per cent. */
export interface WeekPlayer {
  name: string;
  points: number;
  /** The share of managers starting him, a Captain counting 1.5 (2 under Double Captain): `31` for 31%. */
  eoPct: number;
}

/** How many of the most owned, by effective ownership, the flop is picked from. */
const FLOP_POOL = 10;

/**
 * The star and flop of a final week, coaches in the running as the 6th role. Star: the most
 * points × (1 − effective ownership), a tie to the lower ownership. Flop: the fewest points among
 * the 10 most owned (everyone tied at 10th joins), a tie to the higher ownership. Still tied, all
 * tied are returned. No one in the week, no one returned.
 */
export function starAndFlop<T extends WeekPlayer>(players: readonly T[]): { stars: T[]; flops: T[] } {
  const rows = players.map((player) => ({ player, points: player.points, weight: player.eoPct }));
  const { stars, flops } = pickStarAndFlop(rows, 100, FLOP_POOL);
  return { stars: stars.map((r) => r.player), flops: flops.map((r) => r.player) };
}
