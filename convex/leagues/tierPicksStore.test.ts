import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { SHARES_ALONE, SPEC_TIER_CUTOFFS } from "./leagues.fixture";
import { as, entryOf, newEntry, patchSettings, world, type T } from "./store.setup";
import { keepTierPicks } from "./tierPicksStore";
import { LCK } from "../world/season.fixture";
import { MS_PER_HOUR } from "../../shared/time";
import { storeMarkets } from "../world/markets";

/** A Captain on GEN's or T1's mid, and the buff played, for an entry's gameweek. */
const pick = (t: T, entry: Id<"entries">, gameweek: number, captain: "Chovy" | "Faker", buff?: string) =>
  t.run(async (ctx) => {
    const team = captain === "Chovy" ? "GEN" : "T1";
    await ctx.db.insert("picks", { entry, gameweek, slot: "mid", team, role: "mid", handle: captain, captain: true, buyPrice: 0 });
    if (buff !== undefined) await ctx.db.insert("buffPlays", { entry, gameweek, buff });
  });

/** The weeks before `gameweek` final, `order`'s managers finishing on Overall in that order. */
async function finishBefore(t: T, season: Id<"seasons">, gameweek: number, order: readonly Id<"entries">[]) {
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("entryGameweeks").collect()) await ctx.db.delete(row._id);
    for (let week = 1; week < gameweek; week++) {
      for (const [i, entry] of order.entries()) {
        const { firstGameweek } = (await ctx.db.get(entry))!;
        if (week >= firstGameweek) await ctx.db.insert("entryGameweeks", { season, entry, gameweek: week, state: "final", points: order.length - i, hitPoints: 0 });
      }
    }
  });
  for (let week = 1; week < gameweek; week++) await patchGameweek(t, season, week, { state: "final", pointsIn: true });
}

/** The deadline's count, as the job that finishes gameweeks runs it. */
const keep = (t: T, season: Id<"seasons">, gameweek: number) => t.action((ctx) => keepTierPicks(ctx, { season, gameweek }));

/** A gameweek's panel as the page reads it, signed in as `reader`'s account. */
const panel = async (t: T, gameweek: number | undefined, reader?: Id<"entries">) => {
  const args = { ...LCK, gameweek };
  return reader === undefined ? t.query(api.leagues.tierPicksStore.tierPicksOf, args) : (await as(t, reader)).query(api.leagues.tierPicksStore.tierPicksOf, args);
};

/** Two managers on spec/08's shares alone: of two, 1st is Gold III and 2nd is Iron IV. */
async function twoManagers() {
  const { t, t1, lck } = await world();
  await patchSettings(t, lck, { tierCutoffs: SHARES_ALONE });
  const ace = await entryOf(t, "Ace", "United Kingdom", t1);
  const bea = await entryOf(t, "Bea", "South Korea", t1);
  for (const gameweek of [2, 3]) await patchGameweek(t, lck, gameweek, { deadline: Date.now() - MS_PER_HOUR });
  const count = async (gameweek: number, ...order: Id<"entries">[]) => {
    await finishBefore(t, lck, gameweek, order);
    await keep(t, lck, gameweek);
  };
  return { t, lck, ace, bea, count };
}

describe("Captains and buffs by tier stored (spec/08)", () => {
  test("a gameweek's ten rows once its deadline has passed; a tier where nobody played a buff has none", async () => {
    const { t, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy", "Double Captain");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    const read = await panel(t, 2, ace);
    expect(read?.mine).toBe("gold");
    expect(read?.rows).toHaveLength(10);
    const row = (tier: string) => read?.rows.find((r) => r.tier === tier);
    expect(row("gold")).toEqual({
      tier: "gold",
      managers: 1,
      captain: { team: "GEN", role: "mid", handle: "Chovy", name: "Chovy", share: 100 },
      buff: { name: "Double Captain", effect: "doubleCaptain", share: 100 },
    });
    expect(row("iron")).toMatchObject({ captain: { handle: "Faker", share: 100 }, buff: null });
    expect(row("challenger")).toEqual({ tier: "challenger", managers: 0, captain: null, buff: null });
  });

  test("a Captain renamed since the count reads by his new name, his row unchanged (#1078)", async () => {
    const { t, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await t.run((ctx) => ctx.db.insert("players", { handle: "Chovy", oeId: "oe-chovy", name: "ChovyNew" }));
    const captains = (await panel(t, 2))!.rows.flatMap(({ captain }) => captain ?? []);
    expect(captains.map(({ handle, name }) => [handle, name])).toEqual([["Chovy", "ChovyNew"], ["Faker", "Faker"]]);
    const kept = await t.run((ctx) => ctx.db.query("tierPicks").collect());
    expect(kept[0]!.rows.flatMap(({ captain }) => captain ?? [])[0]).toEqual({ team: "GEN", role: "mid", handle: "Chovy", share: 100 });
  });

  test("a Captain moved team with his squad not saved since shows each counted week's team: the old before the move, the new from it (#1076)", async () => {
    const { t, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await t.run(async (ctx) => {
      const { season, role, handle, won } = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Faker")!;
      await ctx.db.insert("prices", { season, fromGameweek: 3, team: "GEN", role, handle, won, setBy: "admin" });
      await storeMarkets(ctx, season);
    });
    for (const gameweek of [2, 3]) await count(gameweek, ace, bea);
    const teams = async (gameweek: number) => (await panel(t, gameweek))!.rows.flatMap(({ captain }) => (captain === null ? [] : [`${captain.handle} ${captain.team}`]));
    expect([await teams(2), await teams(3)]).toEqual([["Chovy GEN", "Faker T1"], ["Chovy GEN", "Faker GEN"]]);
  });

  test("tiers are cut from ranked managers alone: two in their first gameweek leave 1st of two in Gold, and hold none", async () => {
    const { t, t1, lck } = await world();
    await patchSettings(t, lck, { tierCutoffs: SHARES_ALONE });
    await patchGameweek(t, lck, 2, { deadline: Date.now() - MS_PER_HOUR });
    const entries: Id<"entries">[] = [];
    for (const firstGameweek of [1, 1, 2, 2]) {
      const entry = await entryOf(t, `Manager ${entries.length}`, "United Kingdom", t1);
      await t.run((ctx) => ctx.db.patch(entry, { firstGameweek }));
      await pick(t, entry, 2, "Faker");
      entries.push(entry);
    }
    await finishBefore(t, lck, 2, entries);
    await keep(t, lck, 2);
    expect((await panel(t, 2, entries[0]))?.mine).toBe("gold");
    expect((await panel(t, 2, entries[2]))?.mine).toBeNull();
    const signedOut = await panel(t, 2);
    expect(signedOut?.mine).toBeNull();
    expect(signedOut?.rows.map(({ managers }) => managers).reduce((a, b) => a + b)).toBe(2);
  });

  test("with the week before under way, not final, a manager holds a rank but no tier yet, so counts in none", async () => {
    const { t, lck, ace, bea } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await finishBefore(t, lck, 2, [ace, bea]);
    await patchGameweek(t, lck, 1, { state: "live" });
    await keep(t, lck, 2);
    const read = await panel(t, 2, ace);
    expect(read?.mine).toBeNull();
    expect(read?.rows.every(({ managers, captain }) => managers === 0 && captain === null)).toBe(true);
  });

  test("nothing before the deadline, and none for gameweek 1 (Craig, 28 Nov 2026)", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await patchGameweek(t, lck, 2, { deadline: Date.now() + MS_PER_HOUR });
    expect(await panel(t, 2)).toBeNull();
    await patchGameweek(t, lck, 1, { deadline: Date.now() - MS_PER_HOUR });
    await keep(t, lck, 1);
    expect(await panel(t, 1)).toBeNull();
    expect(await panel(t, undefined)).toBeNull();
  });

  test("none for the first week anyone plays, whatever its number: weeks 1 and 2 wiped, everyone starting in week 3 (#1202)", async () => {
    const { t, lck, ace, bea } = await twoManagers();
    for (const gameweek of [1, 2]) await patchGameweek(t, lck, gameweek, { state: "final", pointsIn: false });
    for (const gameweek of [3, 4]) await patchGameweek(t, lck, gameweek, { deadline: Date.now() - MS_PER_HOUR });
    for (const entry of [ace, bea]) await t.run((ctx) => ctx.db.patch(entry, { firstGameweek: 3 }));
    await pick(t, ace, 3, "Chovy");
    await pick(t, bea, 3, "Faker");
    await keep(t, lck, 3);
    expect(await panel(t, 3)).toBeNull();
    expect(await panel(t, undefined)).toBeNull();
    await finishBefore(t, lck, 4, [ace, bea]);
    await keep(t, lck, 4);
    const read = await panel(t, undefined, ace);
    expect(read?.gameweek).toBe(4);
    expect(read?.rows).toHaveLength(10);
    expect(read?.mine).toBe("gold");
  });

  test("a deadline yet to pass can't be counted, and a second count changes nothing", async () => {
    const { t, lck, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await count(2, bea, ace);
    expect((await panel(t, 2, ace))?.mine).toBe("gold");
    await patchGameweek(t, lck, 4, { deadline: Date.now() + MS_PER_HOUR });
    await expect(keep(t, lck, 4)).rejects.toThrow("deadline hasn't passed");
  });

  test("a manager counts in the tier they held at the deadline, after their tier changes", async () => {
    const { t, ace, bea, count } = await twoManagers();
    for (const gameweek of [2, 3]) {
      await pick(t, ace, gameweek, "Chovy");
      await pick(t, bea, gameweek, "Faker");
    }
    await count(2, ace, bea);
    await count(3, bea, ace);
    const week2 = await panel(t, 2, ace);
    expect(week2?.mine).toBe("gold");
    expect(week2?.rows.find((r) => r.tier === "gold")?.captain?.handle).toBe("Chovy");
    const week3 = await panel(t, 3, ace);
    expect(week3?.mine).toBe("iron");
    // With no week named, as Stats asks: the last one counted.
    expect(week2?.gameweek).toBe(2);
    expect(await panel(t, undefined, ace)).toEqual(week3);
    expect(week3?.gameweek).toBe(3);
    expect(week3?.rows.find((r) => r.tier === "gold")?.captain?.handle).toBe("Faker");
  });

  test("a squad nobody changed carries over: its Captain counts at the next deadline, its buff doesn't", async () => {
    const { t, ace, bea, count } = await twoManagers();
    await pick(t, ace, 2, "Chovy", "Double Captain");
    await pick(t, bea, 2, "Faker");
    await count(2, ace, bea);
    await pick(t, bea, 3, "Chovy", "Double Captain");
    await count(3, ace, bea);
    const week3 = await panel(t, 3);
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
      (await panel(t, gameweek))?.rows.find((r) => r.tier === "gold")?.captain;
    expect(await captainIn(2)).toMatchObject({ handle: "Faker", share: 100 });
    expect(await captainIn(3)).toMatchObject({ share: 50 });
  });

  test("more managers than one run could read are counted a page at a time, inside Convex's limits", async () => {
    const { t, t1, lck } = await world({ transactionLimits: true });
    await patchGameweek(t, lck, 2, { deadline: Date.now() - MS_PER_HOUR });
    const MANAGERS = 2_000;
    const entries = [await entryOf(t, "Manager 0", "United Kingdom", t1)];
    const overall = await t.run(async (ctx) => (await ctx.db.query("leagues").withIndex("by_kind", (q) => q.eq("season", lck).eq("kind", "overall")).first())!._id);
    for (let i = 1; i < MANAGERS; i++) entries.push(await newEntry(t, `Manager ${i}`, "United Kingdom", t1, lck));
    for (let from = 0; from < MANAGERS; from += 500) {
      await t.run(async (ctx) => {
        for (const [i, entry] of entries.slice(from, from + 500).entries()) {
          if (from + i > 0) await ctx.db.insert("leagueEntries", { league: overall, entry });
          await ctx.db.insert("entryGameweeks", { season: lck, entry, gameweek: 1, state: "final", points: MANAGERS - from - i, hitPoints: 0 });
          await ctx.db.insert("picks", { entry, gameweek: 2, slot: "mid", team: "T1", role: "mid", handle: "Faker", captain: true, buyPrice: 0 });
        }
      });
    }
    await patchGameweek(t, lck, 1, { state: "final", pointsIn: true });
    await keep(t, lck, 2);
    const rows = (await panel(t, 2))!.rows;
    expect(rows.map(({ managers }) => managers).reduce((a, b) => a + b)).toBe(MANAGERS);
    expect(rows.find(({ tier }) => tier === "gold")?.captain).toMatchObject({ handle: "Faker", share: 100 });
  }, 120_000);

  test("the stored season's cut-offs are spec/08's starting table", async () => {
    const { t, lck } = await world();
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
    expect((await panel(t, 2, ace))?.mine).toBe("challenger");
    expect((await panel(t, 2, bea))?.mine).toBe("bronze");
  });

  test("an entry with no squad in the split it joined in is broken, said so", async () => {
    const { ace, bea, count } = await twoManagers();
    await expect(count(2, ace, bea)).rejects.toThrow(`Entry ${ace} has no squad for gameweek 2.`);
  });

  describe("a manager with no team saved for the new split (spec/03, Between the splits)", () => {
    /** Ace, wiped, and Bea, with a team and Double Captain on, at Split 2's first deadline. */
    async function wiped() {
      const w = await twoManagers();
      const { t, lck, ace, bea } = w;
      await patchGameweek(t, lck, 1, { split: 1 });
      for (const gameweek of [2, 3]) await patchGameweek(t, lck, gameweek, { split: 2 });
      await pick(t, ace, 1, "Chovy");
      await pick(t, bea, 2, "Faker", "Double Captain");
      return w;
    }

    test("counts in the tier he holds, with no Captain and no buff (spec/08, The Leagues page)", async () => {
      const { t, ace, bea, count } = await wiped();
      await count(2, ace, bea);
      const read = await panel(t, 2, ace);
      expect(read?.mine).toBe("gold");
      expect(read?.rows.find((r) => r.tier === "gold")).toMatchObject({ managers: 1, captain: null, buff: null });
      expect(read?.rows.find((r) => r.tier === "iron")).toMatchObject({ managers: 1, captain: { share: 100 } });
    });

    test("is in his tier's shares: of two in it, one with a team, that one's Captain and buff are 50% each", async () => {
      const { t, lck, ace, bea, count } = await wiped();
      await patchSettings(t, lck, { tierCutoffs: [{ tier: "gold", division: 1, topPercent: 100 }] });
      await count(2, ace, bea);
      expect((await panel(t, 2))?.rows.find((r) => r.tier === "gold")).toMatchObject({ managers: 2, captain: { handle: "Faker", share: 50 }, buff: { name: "Double Captain", share: 50 } });
    });
  });
});
