// Auto-fill (spec/09-onboarding.md, Picking as a guest): fill a guest's empty slots with a valid
// squad under budget, as UCL Fantasy and FPL do, at random but spending close to the budget.
import { oneOf } from "../../shared/seeded";
import { priceOf, squadCost, type Prices } from "../squads/budget";
import {
  allPicks, fitsSlot, pickKey, picksPerTeam, squadProblems, STARTER_SLOTS,
  type AnySlot, type Pick, type Squad, type SquadSettings,
} from "../squads/squad";

/** Picks one of the affordable candidates: at random in the app, as FPL's Auto Pick does; the
 *  first in tests. */
export type Chooser = (candidates: Pick[]) => Pick;

/** Any candidate, evenly: a new squad each press. `random` returns a number in [0, 1), as
 *  Math.random does; tests seed it. */
export const randomChooser = (random: () => number): Chooser => (candidates) => oneOf(candidates, random);

/** The budget, null for none, and how far under it Auto-fill aims to spend at most: both in won,
 *  both the season's data (spec/09: "spends close to the budget"). */
export interface AutoFillMoney {
  budget: number | null;
  gap: number;
}

/** No legal squad fits the money left, or the picks already in break a rule. The front door's Auto-fill then does nothing (spec/09; Craig, 23 Dec 2026). */
export class NoLegalFill extends Error {}

/** The squad with every empty slot filled from `pool`. Each choice leaves a fill of the slots still
 *  empty, the cheapest distinct picks within the cap, that the budget covers. Among those it chooses
 *  from the picks that still let the squad reach the budget less the gap, where any do; where none
 *  do, it takes the dearest, the closest it can get. Where filling slot by slot with the cheapest finds
 *  no such choice, every legal fill is weighed. Throws `NoLegalFill` when no valid fill exists, rather
 *  than hand back a squad that breaks a rule. */
export function autoFill(
  squad: Squad,
  pool: readonly Pick[],
  prices: Prices,
  settings: SquadSettings,
  { budget, gap }: AutoFillMoney,
  choose: Chooser,
): Squad {
  const starters = [...squad.starters];
  const bench = [...squad.bench];
  const added: Pick[] = [];
  const empty: AnySlot[] = [
    ...STARTER_SLOTS.flatMap((slot) =>
      Array(Math.max(0, settings.starterSlots[slot] - starters.filter((s) => s.slot === slot).length)).fill(slot),
    ),
    ...Array(Math.max(0, settings.benchSize - bench.length)).fill("bench"),
  ];
  // A pool pick with no price can't be bought, so Auto-fill never offers it.
  const priced = pool.filter((pick) => priceOf(pick, prices) !== undefined);
  const cost = (pick: Pick) => priceOf(pick, prices)!;
  /** Whether a pick, by his key, can join those `taken`: not one of them already, and his team under the cap. */
  const joins = (taken: ReadonlySet<string>, perTeam: ReadonlyMap<string, number>, key: string, { teamId }: Pick) =>
    !taken.has(key) && (settings.teamCap === null || (perTeam.get(teamId) ?? 0) < settings.teamCap);
  const canJoin = (picks: Pick[]) => {
    const perTeam = picksPerTeam(picks);
    const taken = new Set(picks.map(pickKey));
    return (pick: Pick) => joins(taken, perTeam, pickKey(pick), pick);
  };
  const fill = (picks: Pick[], slot: AnySlot) => {
    const fits = canJoin(picks);
    return priced.filter((pick) => fitsSlot(pick.role, slot) && fits(pick));
  };
  const dearestFirst = (a: Pick, b: Pick) => cost(b) - cost(a);
  /** Each empty slot's picks in `order`, sorted once: a fill is tried twice for every candidate, and the
   *  server gets a second a job (convex/admin/testManagerStore.ts). */
  const sortedBySlot = (order: (a: Pick, b: Pick) => number) => {
    const sorted = [...priced].sort(order).map((pick) => ({ pick, key: pickKey(pick), won: cost(pick) }));
    return new Map(empty.map((slot) => [slot, sorted.filter(({ pick }) => fitsSlot(pick.role, slot))]));
  };
  const cheapest = sortedBySlot((a, b) => cost(a) - cost(b));
  const dearest = sortedBySlot(dearestFirst);
  /** The cost of filling `slots` in turn, each with the first distinct pick within the cap in
   *  `order`; null if a slot has none. */
  const completion = (picks: Pick[], slots: AnySlot[], order: typeof cheapest): number | null => {
    const perTeam = picksPerTeam(picks);
    const taken = new Set(picks.map(pickKey));
    let total = 0;
    for (const slot of slots) {
      const next = order.get(slot)!.find(({ pick, key }) => joins(taken, perTeam, key, pick));
      if (!next) return null;
      taken.add(next.key);
      perTeam.set(next.pick.teamId, (perTeam.get(next.pick.teamId) ?? 0) + 1);
      total += next.won;
    }
    return total;
  };
  /** The least that filling `slots` costs over every legal fill, where `completion` tries one; null when
   *  there is none. Slower, so it is asked only when `completion` finds nothing. The teams are taken in
   *  turn, keeping the least each set of filled slots (a bit per slot) has cost so far. */
  const cheapestFill = (picks: Pick[], slots: AnySlot[]): number | null => {
    const perTeam = picksPerTeam(picks);
    const unpicked = priced.filter(canJoin(picks));
    let least = new Map([[0, 0]]);
    for (const teamId of new Set(unpicked.map((pick) => pick.teamId))) {
      const teamPicks = unpicked.filter((pick) => pick.teamId === teamId);
      const room = settings.teamCap === null ? teamPicks.length : settings.teamCap - (perTeam.get(teamId) ?? 0);
      // The least by how many of this team's picks it uses: none, one, up to its room under the cap.
      const using = [least, ...Array.from({ length: room }, () => new Map<number, number>())];
      for (const pick of teamPicks) {
        // Most used first, so no pick fills two slots.
        for (let used = using.length - 2; used >= 0; used--) {
          for (const [filled, total] of using[used]!) {
            slots.forEach((slot, i) => {
              const nowFilled = filled | (1 << i);
              if (nowFilled !== filled && fitsSlot(pick.role, slot)) keepLeast(using[used + 1]!, nowFilled, total + cost(pick));
            });
          }
        }
      }
      least = new Map(least);
      for (const costs of using.slice(1)) for (const [filled, total] of costs) keepLeast(least, filled, total);
    }
    return least.get((1 << slots.length) - 1) ?? null;
  };

  while (empty.length > 0) {
    const slot = empty.shift()!;
    const picks = allPicks({ starters, bench });
    const spent = squadCost({ starters, bench }, prices);
    const affordable = (restOf: (picks: Pick[]) => number | null) => fill(picks, slot).filter((pick) => {
      const rest = restOf([...picks, pick]);
      return rest !== null && (budget === null || spent + cost(pick) + rest <= budget);
    });
    const bySlot = affordable((chosen) => completion(chosen, empty, cheapest));
    const candidates = bySlot.length > 0 ? bySlot : affordable((chosen) => cheapestFill(chosen, empty));
    if (candidates.length === 0) throw new NoLegalFill(`Auto-fill found no pick for the ${slot} slot within the rules.`);
    const near = budget === null ? candidates : candidates.filter((pick) => {
      const most = completion([...picks, pick], empty, dearest);
      return most !== null && spent + cost(pick) + most >= budget - gap;
    });
    const pick = near.length > 0 ? choose(near) : [...candidates].sort(dearestFirst)[0]!;
    added.push(pick);
    if (slot === "bench") bench.push(pick);
    else starters.push({ slot, pick });
  }
  const filled = dearestStart(squad, { starters, bench }, added.sort(dearestFirst));
  // The fills keep to the rules, so what is broken came in with the squad: a kept player moved team (spec/01, The coach).
  const [broken] = squadProblems(filled, settings);
  if (broken) throw new NoLegalFill(`Auto-fill was given a squad that breaks the ${broken.rule} rule.`);
  return filled;
}

/** `filled` with the picks `added` to `squad`, dearest first, seated again so the dearest start: each takes his role's empty
 *  slot, else the Flex, else the bench. The picks already in stay where they were put. */
function dearestStart(squad: Squad, filled: Squad, added: readonly Pick[]): Squad {
  const kept = new Set(allPicks(squad).map(pickKey));
  const starters = [...filled.starters];
  const bench = [...squad.bench];
  const own = (pick: Pick) => (at: number) => starters[at]!.slot === pick.role;
  const fits = (pick: Pick) => (at: number) => fitsSlot(pick.role, starters[at]!.slot);
  let seats = filled.starters.flatMap(({ pick }, at) => (kept.has(pickKey(pick)) ? [] : [at]));
  for (const pick of added) {
    const seat = seats.find(own(pick)) ?? seats.find(fits(pick));
    if (seat === undefined) bench.push(pick);
    else starters[seat] = { slot: starters[seat]!.slot, pick };
    seats = seats.filter((at) => at !== seat);
  }
  return { starters, bench };
}

/** Keeps `total` under `key` where it is the least so far. */
function keepLeast(least: Map<number, number>, key: number, total: number) {
  if (total < (least.get(key) ?? Infinity)) least.set(key, total);
}
