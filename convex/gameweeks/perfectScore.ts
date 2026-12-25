// The Perfect score (spec/12, Pages; #892): the most a team could have scored in a gameweek, whatever it would
// have cost. Its starters fill the season's slots under the team cap, one of the players its Captain.
// The bench scores nothing and always has players from other teams to fill it, so it is left out.
import { multiplied } from "../squads/carry";
import { fitsSlot, pickKey, STARTER_SLOTS, type Pick, type SquadSettings, type StarterSlot } from "../squads/squad";
import { addTo } from "../../shared/addTo";

/** Someone who may be picked, with his points in the week. */
interface Scorer {
  pick: Pick;
  points: number;
}

/** The best so far with some of the slots filled: with no Captain among them yet, and with one. */
interface Best {
  uncaptained: number;
  captained: number;
}

const NONE = -Infinity;

/** One team's best picks for `slots`, its best in each role before the flex takes the best left; null where it
 *  can't fill them. `scorers` are its own, from the most points down. */
function fromTeam(scorers: readonly Scorer[], slots: readonly StarterSlot[]): Scorer[] | null {
  const picked: Scorer[] = [];
  for (const slot of slots) {
    const next = scorers.find((one) => fitsSlot(one.pick.role, slot) && !picked.includes(one));
    if (next === undefined) return null;
    picked.push(next);
  }
  return picked;
}

/** The most a team picked from `roster` could have scored on `weekPoints` (by `pickKey`; a pick with none
 *  scored 0), or null where the roster can't fill every slot.
 *
 *  Teams are taken one at a time, each filling any of the slots still open up to the cap, so what is kept is only
 *  the best for each set of slots filled. A set of slots is a bit mask: bit 0 is the first slot. */
export function perfectScore(
  roster: Iterable<Pick>,
  weekPoints: ReadonlyMap<string, number>,
  { starterSlots, teamCap }: { starterSlots: SquadSettings["starterSlots"]; teamCap: SquadSettings["teamCap"] },
  captainMultiplier: number,
): number | null {
  // In STARTER_SLOTS' order, so the flex comes after the roles it could take from.
  const slots: StarterSlot[] = STARTER_SLOTS.flatMap((slot) => Array<StarterSlot>(starterSlots[slot]).fill(slot));
  const sets = Array.from({ length: 2 ** slots.length }, (_, set) => ({ set, slots: slots.filter((_slot, i) => set & (1 << i)) }));
  const teams = new Map<string, Scorer[]>();
  for (const pick of roster) addTo(teams, pick.teamId, { pick, points: weekPoints.get(pickKey(pick)) ?? 0 });

  let best = new Map<number, Best>([[0, { uncaptained: 0, captained: NONE }]]);
  for (const scorers of teams.values()) {
    scorers.sort((a, b) => b.points - a.points);
    const shares = sets
      .filter((one) => one.slots.length > 0 && one.slots.length <= (teamCap ?? slots.length))
      .flatMap(({ set, slots: wanted }) => {
        const picked = fromTeam(scorers, wanted);
        if (picked === null) return [];
        const points = picked.reduce((total, one) => total + one.points, 0);
        const captainAdds = Math.max(NONE, ...picked.filter(({ pick }) => pick.role !== "coach").map((one) => multiplied(one.points, captainMultiplier) - one.points));
        return [{ set, points, captainAdds }];
      });
    const next = new Map(best);
    for (const [filled, so] of best) {
      for (const { set, points, captainAdds } of shares) {
        if (filled & set) continue;
        const held = next.get(filled | set) ?? { uncaptained: NONE, captained: NONE };
        next.set(filled | set, {
          uncaptained: Math.max(held.uncaptained, so.uncaptained + points),
          captained: Math.max(held.captained, so.captained + points, so.uncaptained + points + captainAdds),
        });
      }
    }
    best = next;
  }
  const whole = best.get(sets.length - 1)?.captained ?? NONE;
  return whole === NONE ? null : whole;
}
