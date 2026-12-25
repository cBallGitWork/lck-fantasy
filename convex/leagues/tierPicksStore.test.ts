import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { SPEC_TIER_CUTOFFS } from "./leagues.fixture";
import { newEntry, patchSettings, world, type T } from "./store.setup";
import { MS_PER_HOUR } from "../../shared/time";

const store = internal.leagues.tierPicksStore;

/** A Captain on GEN's or T1's mid, and the buff played, for an entry's gameweek. */
const pick = (t: T, entry: Id<"entries">, gameweek: number, captain: "Chovy" | "Faker", buff?: string) =>
  t.run(async (ctx) => {
    const team = captain === "Chovy" ? "GEN" : "T1";
    await ctx.db.insert("picks", { entry, gameweek, slot: "mid", team, role: "mid", handle: captain, captain: true, buyPrice: 0 });
    if (buff !== undefined) await ctx.db.insert("buffPlays", { entry, gameweek, buff });
  });

/** Two managers on spec/08's cut-offs: of two, 1st is Gold III and 2nd is Iron IV. */
async function twoManagers() {
  const { t, t1, lck } = await world();
  const ace = await newEntry(t, "Ace", "GB", t1, lck);
  const bea = await newEntry(t, "Bea", "KR", t1, lck);
  for (const gameweek of [2, 3]) await patchGameweek(t, lck, gameweek, { deadline: Date.now() - MS_PER_HOUR });
  const count = (gameweek: number, first: Id<"entries">, second: Id<"entries">) =>
    t.mutation(store.countTierPicks, {
      season: lck,
      gameweek,
      ranks: [
        { entry: first, rank: 1 },
        { entry: second, rank: 2 },
      ],
    });
  return { t, lck, ace, bea, count };
}

describe("Captains and buffs by tier stored (spec/08)", () => {
  test("a gameweek's ten rows once its deadline has passed; a tier where nobody played a buff has none", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy", "Double Captain");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    const read = await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: ace });
    expect(read?.mine).toBe("gold");
    expect(read?.rows).toHaveLength(10);
    const row = (tier: string) => read?.rows.find((r) => r.tier === tier);
    expect(row("gold")).toEqual({
      tier: "gold",
      managers: 1,
      captain: { team: "GEN", role: "mid", handle: "Chovy", share: 100 },
      buff: { name: "Double Captain", effect: "doubleCaptain", share: 100 },
    });
    expect(row("iron")).toMatchObject({ captain: { handle: "Faker", share: 100 }, buff: null });
    expect(row("challenger")).toEqual({ tier: "challenger", managers: 0, captain: null, buff: null });
  });

  test("tiers are cut from ranked managers alone: two Unranked beside them leave 1st of two in Gold", async () => {
    const { t, t1, lck } = await world();
    await patchGameweek(t, lck, 2, { deadline: Date.now() - MS_PER_HOUR });
    const ranks: { entry: Id<"entries">; rank: number | null }[] = [];
    for (const rank of [1, 2, null, null]) {
      const entry = await newEntry(t, `Manager ${ranks.length}`, "GB", t1, lck);
      await pick(t, entry, 2, "Faker");
      ranks.push({ entry, rank });
    }
    await t.mutation(store.countTierPicks, { season: lck, gameweek: 2, ranks });
    expect((await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: ranks[0]!.entry }))?.mine).toBe("gold");
  });

  test("nothing before the deadline, and none for gameweek 1 (Craig, 28 Nov 2026)", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await patchGameweek(t, lck, 2, { deadline: Date.now() + MS_PER_HOUR });
    expect(await t.query(store.tierPicksOf, { season: lck, gameweek: 2 })).toBeNull();
    await patchGameweek(t, lck, 1, { deadline: Date.now() - MS_PER_HOUR });
    expect(await t.query(store.tierPicksOf, { season: lck, gameweek: 1 })).toBeNull();
  });

  test("a deadline yet to pass can't be counted, and a gameweek is counted once", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await expect(count(2, ace, bea)).rejects.toThrow("already counted");
    await patchGameweek(t, lck, 4, { deadline: Date.now() + MS_PER_HOUR });
    await expect(t.mutation(store.countTierPicks, { season: lck, gameweek: 4, ranks: [] })).rejects.toThrow(
      "deadline hasn't passed",
    );
  });

  test("a manager counts in the tier they held at the deadline, after their tier changes", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    for (const gameweek of [2, 3]) {
      await pick(t, ace, gameweek, "Chovy");
      await pick(t, bea, gameweek, "Faker");
    }
    await count(2, ace, bea);
    await count(3, bea, ace);
    const week2 = await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: ace });
    expect(week2?.mine).toBe("gold");
    expect(week2?.rows.find((r) => r.tier === "gold")?.captain?.handle).toBe("Chovy");
    const week3 = await t.query(store.tierPicksOf, { season: lck, gameweek: 3, entry: ace });
    expect(week3?.mine).toBe("iron");
    expect(week3?.rows.find((r) => r.tier === "gold")?.captain?.handle).toBe("Faker");
  });

  test("a squad nobody changed carries over: its Captain counts at the next deadline, its buff doesn't", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy", "Double Captain");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await pick(t, bea, 3, "Chovy", "Double Captain");
    await count(3, ace, bea);
    const week3 = await t.query(store.tierPicksOf, { season: lck, gameweek: 3 });
    expect(week3?.rows.find((r) => r.tier === "gold")).toMatchObject({ captain: { handle: "Chovy" }, buff: null });
    expect(week3?.rows.find((r) => r.tier === "iron")).toMatchObject({ captain: { handle: "Chovy" }, buff: { name: "Double Captain" } });
  });

  test("a second Captain counts only in the week his picks were saved for, not once they carry over (spec/04)", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy", "Double Captain");
    await t.run((ctx) => ctx.db.insert("picks", { entry: ace, gameweek: 2, slot: "flex", team: "T1", role: "mid", handle: "Faker", captain: true, buyPrice: 0 }));
    await pick(t, bea, 2, "Faker");
    // Both in one tier: Faker is on both teams in week 2, and only on Bea's once Ace's second C is off.
    const oneTier = [{ tier: "gold", division: 1, topPercent: 100 }] as const;
    await patchSettings(t, lck, { tierCutoffs: [...oneTier] });
    await count(2, ace, bea);
    await count(3, ace, bea);
    const captainIn = async (gameweek: number) =>
      (await t.query(store.tierPicksOf, { season: lck, gameweek }))?.rows.find((r) => r.tier === "gold")?.captain;
    expect(await captainIn(2)).toMatchObject({ handle: "Faker", share: 100 });
    expect(await captainIn(3)).toMatchObject({ share: 50 });
  });

  test("a count of more managers than one run could read two ranges each for stays inside Convex's limits", async () => {
    const { t, t1, lck } = await world({ transactionLimits: true });
    await patchGameweek(t, lck, 2, { deadline: Date.now() - MS_PER_HOUR });
    const MANAGERS = 1_030;
    const ranks: { entry: Id<"entries">; rank: number }[] = [];
    for (let i = 0; i < MANAGERS; i++) {
      const entry = await newEntry(t, `Manager ${i}`, "GB", t1, lck);
      await pick(t, entry, 2, "Faker");
      ranks.push({ entry, rank: i + 1 });
    }
    await t.mutation(store.countTierPicks, { season: lck, gameweek: 2, ranks });
    expect((await t.query(store.tierPicksOf, { season: lck, gameweek: 2 }))?.rows).toHaveLength(10);
  }, 120_000);

  test("the stored season's cut-offs are spec/08's starting table", async () => {
    const { t, lck } = await twoManagers();
    const stored = await t.run(async (ctx) => (await ctx.db.get(lck))!.settings.tierCutoffs);
    expect(stored).toEqual(SPEC_TIER_CUTOFFS);
  });

  test("a tier count reads the cut-offs from the season", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    const halves = [
      { tier: "challenger", division: null, topPercent: 50 },
      { tier: "bronze", division: 1, topPercent: 100 },
    ] as const;
    await patchSettings(t, lck, { tierCutoffs: [...halves] });
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    expect((await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: ace }))?.mine).toBe("challenger");
    expect((await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: bea }))?.mine).toBe("bronze");
  });

  test("an entry with no squad in the split it joined in is broken, said so", async () => {
    const { ace, bea, count } = await twoManagers();
    await expect(count(2, ace, bea)).rejects.toThrow(`Entry ${ace} has no squad for gameweek 2.`);
  });

  test("a manager with no team saved for the new split keeps his tier but counts in no row (spec/03, Between the splits)", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await patchGameweek(t, lck, 1, { split: 1 });
    for (const gameweek of [2, 3]) await patchGameweek(t, lck, gameweek, { split: 2 });
    await pick(t, ace, 1, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    const read = await t.query(store.tierPicksOf, { season: lck, gameweek: 2, entry: ace });
    expect(read?.mine).toBe("gold");
    expect(read?.rows.find((r) => r.tier === "gold")).toMatchObject({ managers: 0, captain: null });
    expect(read?.rows.find((r) => r.tier === "iron")).toMatchObject({ managers: 1 });
  });
});
