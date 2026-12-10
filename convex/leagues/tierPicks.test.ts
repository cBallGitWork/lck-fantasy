import { describe, expect, test } from "vitest";
import { pickKey, type Pick } from "../squads/squad";
import { tierPicks, type DeadlinePicks } from "./tierPicks";
import { TIER_NAMES } from "./tiers";

const player = (id: string, teamId: string): Pick => ({ id, teamId, role: "mid" });
const CHOVY = player("Chovy", "GEN");
const FAKER = player("Faker", "T1");
const ZEKA = player("Zeka", "HLE");
const OTHERS = ["Kiin", "Ruler", "Canyon"].map((id) => player(id, "GEN"));
/** Made-up prices, in won: Faker the dearest, Zeka the same as Chovy. */
const PRICES = new Map([
  ...[CHOVY, ZEKA, ...OTHERS].map((pick) => [pickKey(pick), 17_500_000] as const),
  [pickKey(FAKER), 18_500_000],
]);

const managers = (count: number, picks: Omit<DeadlinePicks, "tier">, tier: DeadlinePicks["tier"] = "gold") =>
  Array.from({ length: count }, (): DeadlinePicks => ({ tier, ...picks }));

const rowOf = (all: DeadlinePicks[], tier: DeadlinePicks["tier"]) => tierPicks(all, PRICES).find((row) => row.tier === tier);

describe("Captains and buffs by tier (spec/08)", () => {
  test("ten rows, Challenger to Iron, each share of every manager in the tier", () => {
    const rows = tierPicks([...managers(3, { captains: [CHOVY], buff: "Bench Boost" }), ...managers(1, { captains: [FAKER], buff: null })], PRICES);
    expect(rows.map((row) => row.tier)).toEqual([...TIER_NAMES]);
    expect(rows.find((row) => row.tier === "gold")).toEqual({
      tier: "gold",
      managers: 4,
      captain: { pick: CHOVY, share: 75 },
      buff: { name: "Bench Boost", share: 75 },
    });
  });

  test("Double Captain: both Captains count once each for that manager (Craig, 28 Nov 2026)", () => {
    // Gold has 100 managers: 10 play Double Captain on Chovy and Faker, 30 others captain Chovy,
    // and the other 60 are spread over three more. Chovy 40%, Faker 10%.
    const gold = [
      ...managers(10, { captains: [CHOVY, FAKER], buff: "Double Captain" }),
      ...managers(30, { captains: [CHOVY], buff: null }),
      ...OTHERS.flatMap((other) => managers(20, { captains: [other], buff: null })),
    ];
    expect(rowOf(gold, "gold")).toMatchObject({ managers: 100, captain: { pick: CHOVY, share: 40 }, buff: { name: "Double Captain", share: 10 } });
  });

  test("a tie shows one Captain: the most expensive, then the first by name (Craig, 28 Nov 2026)", () => {
    const dearer = [...managers(2, { captains: [CHOVY], buff: null }), ...managers(2, { captains: [FAKER], buff: null })];
    expect(rowOf(dearer, "gold")?.captain).toEqual({ pick: FAKER, share: 50 });
    const samePrice = [...managers(2, { captains: [ZEKA], buff: null }), ...managers(2, { captains: [CHOVY], buff: null })];
    expect(rowOf(samePrice, "gold")?.captain).toEqual({ pick: CHOVY, share: 50 });
  });

  test("shares are whole per cent: Gold of 3, 1 captains Chovy, is 33% (spec/08-leagues.md:172)", () => {
    const gold = [...managers(1, { captains: [CHOVY], buff: "Bench Boost" }), ...managers(2, { captains: [], buff: null })];
    expect(rowOf(gold, "gold")).toMatchObject({ captain: { pick: CHOVY, share: 33 }, buff: { name: "Bench Boost", share: 33 } });
  });

  test("a buff tie goes to the first by name, as a buff has no price: Bench Boost before Coach Diff (spec/08-leagues.md:181)", () => {
    const tied = [...managers(1, { captains: [CHOVY], buff: "Coach Diff" }), ...managers(1, { captains: [CHOVY], buff: "Bench Boost" })];
    expect(rowOf(tied, "gold")?.buff).toEqual({ name: "Bench Boost", share: 50 });
  });

  test("a tier where nobody played a buff has no buff; a tier nobody held still has its row, with neither", () => {
    const all = managers(5, { captains: [CHOVY], buff: null });
    expect(rowOf(all, "gold")).toMatchObject({ managers: 5, buff: null });
    expect(rowOf(all, "challenger")).toEqual({ tier: "challenger", managers: 0, captain: null, buff: null });
  });

  test("an Unranked manager counts in no tier", () => {
    const rows = tierPicks(managers(3, { captains: [CHOVY], buff: "Bench Boost" }, "unranked"), PRICES);
    expect(rows.every((row) => row.managers === 0 && row.captain === null)).toBe(true);
  });
});
