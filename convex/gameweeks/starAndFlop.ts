// The gameweek's star and flop (spec/12-pages.md, Home): the same pair for every manager, picked
// from effective ownership once the gameweek is final.
import type { BuffLineup } from "../squads/buffs";
import { pickKey } from "../squads/squad";

/** One manager's gameweek as it scored: the line-up after auto-subs or with a Bench Boost bench,
 *  and who took a multiplier, which also weighs them in effective ownership: a Captain 1.5, both
 *  Captains under Double Captain 2 (spec/12, Home: "as it scored", Craig, 15 and 17 Nov 2026). */
export type ManagerLineup = Pick<BuffLineup, "lineup" | "multipliers">;

/** How many of the most owned, by effective ownership, the flop is picked from (spec/12, Home). */
export const FLOP_POOL_SIZE = 10;

interface StarAndFlopSettings {
  /** How many picks, highest effective ownership first, the flop is picked from. */
  flopPoolSize: number;
}

export interface Ownership {
  /** A `pickKey`: a player, or a team's coach, the 6th role. */
  key: string;
  points: number;
  /** A share of managers: 0.5 is 50%. Over 1 when more than two thirds carry him. */
  effectiveOwnership: number;
}

interface StarAndFlop {
  /** Every pick that scored or was started, by `pickKey`. */
  ownership: Map<string, Ownership>;
  /** More than one only when still tied after the tie-break: both are shown. Empty with no picks. */
  stars: Ownership[];
  flops: Ownership[];
}

/** Effective ownership, the star and the flop. `points` holds each pick's gameweek points by
 *  `pickKey`; a started pick with none scores 0. */
export function starAndFlop(
  managers: readonly ManagerLineup[],
  points: ReadonlyMap<string, number>,
  settings: StarAndFlopSettings,
): StarAndFlop {
  // Weights stay as counts (a Captain 1.5) so the comparisons below are exact, not float shares.
  const weights = new Map<string, number>([...points.keys()].map((key) => [key, 0]));
  for (const [key, { weight }] of weighPicks(managers)) weights.set(key, weight);

  const count = managers.length;
  const ownership = new Map<string, Ownership>();
  for (const [key, weight] of weights) {
    ownership.set(key, { key, points: points.get(key) ?? 0, effectiveOwnership: count === 0 ? 0 : weight / count });
  }
  if (count === 0) return { ownership, stars: [], flops: [] };

  const picks = [...ownership.values()].map((owned) => ({ owned, points: owned.points, weight: weights.get(owned.key) ?? 0 }));
  const { stars, flops } = pickStarAndFlop(picks, count, settings.flopPoolSize);
  return { ownership, stars: stars.map((p) => p.owned), flops: flops.map((p) => p.owned) };
}

/** How `managers` hold each pick that counts for one of them, by `pickKey`: how many have him counting,
 *  and that with each one's multiplier, a Captain 1.5: over the managers' count, his effective ownership. */
export function weighPicks(managers: readonly ManagerLineup[]): Map<string, { counting: number; weight: number }> {
  const held = new Map<string, { counting: number; weight: number }>();
  for (const { lineup, multipliers } of managers) {
    for (const { pick } of lineup) {
      const key = pickKey(pick);
      const { counting, weight } = held.get(key) ?? { counting: 0, weight: 0 };
      held.set(key, { counting: counting + 1, weight: weight + (multipliers.get(key) ?? 1) });
    }
  }
  return held;
}

/** What a pick is judged on: his points, and how much of the full weight has him. */
interface Weighed {
  points: number;
  weight: number;
}

/** The star and flop among `picks`. `fullWeight` is every manager having him once: the managers'
 *  count, or 100 for per cents. More than one only when still tied; empty with no picks. */
export function pickStarAndFlop<T extends Weighed>(picks: readonly T[], fullWeight: number, flopPoolSize: number): { stars: T[]; flops: T[] } {
  // Star: the most points × (1 − effective ownership); a tie goes to the lower ownership.
  const starScore = (p: T) => p.points * (fullWeight - p.weight);
  const stars = best(picks, (a, b) => starScore(b) - starScore(a) || a.weight - b.weight);

  // Flop: the fewest points among the most owned; everyone tied at the pool's last place joins,
  // and a tie goes to the higher ownership.
  const byOwnership = [...picks].sort((a, b) => b.weight - a.weight);
  const cutoff = byOwnership[Math.min(flopPoolSize, byOwnership.length) - 1];
  const pool = cutoff === undefined ? [] : byOwnership.filter((p) => p.weight >= cutoff.weight);
  const flops = best(pool, (a, b) => a.points - b.points || b.weight - a.weight);
  return { stars, flops };
}

/** Every pick that sorts first under `order`, ties included. */
function best<T>(picks: readonly T[], order: (a: T, b: T) => number): T[] {
  const [first] = [...picks].sort(order);
  return first === undefined ? [] : picks.filter((p) => order(p, first) === 0);
}
