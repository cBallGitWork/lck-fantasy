// spec/09-onboarding.md (Picking as a guest): "A kept squad that is impossible, such as 12 starters or
// a made-up player, is dropped and the pick starts fresh. A kept player who has left the roster comes
// back as an empty slot, the rest kept" (Craig, 8 Dec 2026).
import { describe, expect, test } from "vitest";
import type { Squad } from "../../../convex/squads/squad";
import { PART_SQUAD, PLAYERS, RULES } from "./fixtures";
import { keptToday } from "./pick";

const [zeus, faker, ruler, kkOma] = PART_SQUAD.starters;
const without = (name: string) => PLAYERS.filter((p) => p.name !== name);

describe("a kept squad against today's list", () => {
  test("a squad that still fits comes back as it was", () => {
    expect(keptToday(PART_SQUAD, PLAYERS, RULES.squad)).toEqual(PART_SQUAD);
  });

  test("a player who has left the roster comes back as an empty place, the rest kept", () => {
    expect(keptToday(PART_SQUAD, without("Faker"), RULES.squad)).toEqual({ starters: [zeus, ruler, kkOma], bench: [] });
  });

  test("a player who moved team comes back on his new team", () => {
    const moved = PLAYERS.map((p) => (p.name === "Faker" ? { ...p, team: "GEN" } : p));
    expect(keptToday(PART_SQUAD, moved, RULES.squad)!.starters[1]).toEqual({ slot: "mid", pick: { ...faker!.pick, teamId: "GEN" } });
  });

  test("12 starters, three coaches or the same player twice is impossible: dropped", () => {
    const twelve: Squad = { ...PART_SQUAD, starters: Array.from({ length: 3 }, () => PART_SQUAD.starters).flat() };
    expect(keptToday(twelve, PLAYERS, RULES.squad)).toBeNull();
    const coaches: Squad = { ...PART_SQUAD, starters: [...PART_SQUAD.starters, kkOma!, kkOma!] };
    expect(keptToday(coaches, PLAYERS, RULES.squad)).toBeNull();
    const twice: Squad = { ...PART_SQUAD, bench: [faker!.pick] };
    expect(keptToday(twice, PLAYERS, RULES.squad)).toBeNull();
  });

  test("a made-up player, in a role the list doesn't give him or a place his role can't fill, is impossible: dropped", () => {
    const asBot: Squad = { ...PART_SQUAD, starters: [zeus!, { slot: "bot", pick: { ...faker!.pick, role: "bot" } }] };
    expect(keptToday(asBot, PLAYERS, RULES.squad)).toBeNull();
    const inTop: Squad = { ...PART_SQUAD, starters: [{ slot: "top", pick: faker!.pick }] };
    expect(keptToday(inTop, PLAYERS, RULES.squad)).toBeNull();
  });
});
