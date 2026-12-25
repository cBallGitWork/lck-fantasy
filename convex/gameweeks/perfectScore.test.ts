import { describe, expect, test } from "vitest";
import { multiplied } from "../squads/carry";
import { fitsSlot, pickKey, PLAYER_ROLES, STARTER_SLOTS, type Pick, type SquadSettings } from "../squads/squad";
import { REGULAR_SETTINGS } from "../squads/squads.fixture";
import { perfectScore } from "./perfectScore";

const CAPTAIN = 1.5;
/** A small season: one of each slot, two from a team at most. */
const SMALL: SquadSettings = { ...REGULAR_SETTINGS, teamCap: 2 };

const player = (teamId: string, role: Pick["role"], id = `${teamId} ${role}`): Pick => ({ id: role === "coach" ? teamId : id, teamId, role });
/** A team's five and its coach. */
const team = (teamId: string): Pick[] => [...PLAYER_ROLES, "coach" as const].map((role) => player(teamId, role));

/** The best of every team there is, each tried. */
function everyTeam(roster: readonly Pick[], points: ReadonlyMap<string, number>, teamCap: number | null): number | null {
  let best: number | null = null;
  const fill = (chosen: Pick[]) => {
    const slot = STARTER_SLOTS[chosen.length];
    if (slot === undefined) {
      const of = (pick: Pick) => points.get(pickKey(pick)) ?? 0;
      for (const captain of chosen.filter((pick) => pick.role !== "coach")) {
        const total = chosen.reduce((sum, pick) => sum + (pick === captain ? multiplied(of(pick), CAPTAIN) : of(pick)), 0);
        if (best === null || total > best) best = total;
      }
      return;
    }
    for (const pick of roster) {
      if (!fitsSlot(pick.role, slot) || chosen.includes(pick)) continue;
      if (teamCap !== null && chosen.filter((one) => one.teamId === pick.teamId).length >= teamCap) continue;
      fill([...chosen, pick]);
    }
  };
  fill([]);
  return best;
}

/** Points from −4 to 15, the same each run. */
function madeUpPoints(roster: readonly Pick[], seed: number): Map<string, number> {
  let at = seed;
  const next = () => (at = (at * 48271) % 2147483647);
  next();
  return new Map(roster.map((pick) => [pickKey(pick), (next() % 20) - 4]));
}

describe("the Perfect score (spec/12; #892)", () => {
  const roster = ["T1", "GEN", "HLE", "DK"].flatMap(team);

  test.each([1, 2, 3, 4, 5, 6])("is the best of every team there is, the cap on, points %i", (seed) => {
    const points = madeUpPoints(roster, seed);
    expect(perfectScore(roster, points, SMALL, CAPTAIN)).toBe(everyTeam(roster, points, SMALL.teamCap));
  });

  test("is the best of every team there is with no cap, and with two tops at one team", () => {
    const wider = [...roster.slice(0, 18), player("T1", "top", "T1 other top")];
    const points = madeUpPoints(wider, 9);
    expect(perfectScore(wider, points, { ...SMALL, teamCap: null }, CAPTAIN)).toBe(everyTeam(wider, points, null));
    expect(perfectScore(wider, points, SMALL, CAPTAIN)).toBe(everyTeam(wider, points, SMALL.teamCap));
  });

  test("the cap counts: a team whose six scored 10 each gives two of them, not six", () => {
    const points = new Map(team("T1").map((pick) => [pickKey(pick), 10]));
    expect(perfectScore(roster, points, SMALL, CAPTAIN)).toBe(10 + 15);
    expect(perfectScore(roster, points, { ...SMALL, teamCap: null }, CAPTAIN)).toBe(6 * 10 + 5);
  });

  test("the coach is never the Captain, however many points he has", () => {
    const points = new Map([[pickKey(player("T1", "coach")), 30], [pickKey(player("GEN", "mid")), 9]]);
    expect(perfectScore(roster, points, SMALL, CAPTAIN)).toBe(30 + 13);
  });

  test("a roster that can't fill every slot has none", () => {
    expect(perfectScore(roster.filter((pick) => pick.role !== "support"), new Map(), SMALL, CAPTAIN)).toBeNull();
  });
});
