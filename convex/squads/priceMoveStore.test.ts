import { describe, expect, test } from "vitest";
import { WON_PER_M } from "../../src/parts/text/money";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { HOUR, newEntry, world, type T } from "../leagues/store.setup";
import { LCK_2027 } from "../world/season";

const movePrices = internal.squads.priceMoveStore.movePrices;
const m = (x: number) => Math.round(x * WON_PER_M);
/** A line where 10 points a series on the best team is the top price. */
const LINE = { ownLow: 0, ownHigh: 10, teamLow: 0, teamHigh: 1, coachLow: 0, coachHigh: 10, topBlend: 1 };
const FIRST = LCK_2027.prices[0]!.picks;
/** A price row's pick by handle, or a coach by its team's code. */
const pick = (name: string) => FIRST.find((p) => p.handle === name || (p.role === "coach" && p.team === name))!;

/** Gameweeks 1 to 3's deadlines an hour ago, `managers` entries, and their squads saved at gameweek 1. */
async function season(managers: number, squad: string[]) {
  const { t, t1, lck } = await world();
  await t.run(async (ctx) => {
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number <= 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() - HOUR });
  });
  const entries: Id<"entries">[] = [];
  for (let i = 0; i < managers; i++) entries.push(await newEntry(t, `Team ${i}`, "KR", t1, lck));
  for (const entry of entries) await save(t, entry, 1, squad);
  return { t, t1, lck, entries };
}

/** An entry's squad saved for a gameweek. */
const save = (t: T, entry: Id<"entries">, gameweek: number, names: string[]) =>
  t.run(async (ctx) => {
    for (const name of names) {
      const { won, ...priced } = pick(name);
      await ctx.db.insert("picks", { entry, gameweek, slot: "bench", ...priced, captain: false, buyPrice: won });
    }
  });

/** The prices stored from a gameweek, by handle or coach's team. */
async function storedFrom(t: T, lck: Id<"seasons">, gameweek: number) {
  const rows = await t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", gameweek)).collect());
  return new Map(rows.map((row) => [row.handle ?? row.team, row.won]));
}

const move = (t: T, lck: Id<"seasons">, gameweek: number, form: { name: string; points: number[][]; played: boolean }[] = []) =>
  t.mutation(movePrices, {
    season: lck,
    gameweek,
    line: LINE,
    form: form.map(({ name, points, played }) => {
      const { team, role, handle } = pick(name);
      return { team, role, handle, teamShare: 1, weekSeriesPoints: points, playedLastWeek: played };
    }),
  });

describe("each deadline's price move stored (spec/02, Price moves)", () => {
  test("transfers since the last deadline move a pick a step, stored from the next gameweek", async () => {
    const { t, lck, entries } = await season(20, ["Chovy", "T1"]);
    for (const entry of entries.slice(0, 2)) await save(t, entry, 2, ["Faker", "GEN"]);
    for (const entry of entries.slice(2)) await save(t, entry, 2, ["Chovy", "T1"]);
    expect(await move(t, lck, 2)).toMatchObject({ moved: expect.any(Number) });
    const next = await storedFrom(t, lck, 3);
    expect(next.get("Faker")).toBe(pick("Faker").won + m(0.2));
    expect(next.get("Chovy")).toBe(pick("Chovy").won - m(0.2));
    expect(next.get("GEN")).toBe(pick("GEN").won + m(0.2));
    expect(next.get("T1")).toBe(pick("T1").won - m(0.2));
  });

  test("a new squad counts as owners, not transfers in; a pick few own falls a step", async () => {
    const { t, t1, lck, entries } = await season(1, ["Chovy"]);
    await save(t, entries[0]!, 2, ["Chovy"]);
    const late = await newEntry(t, "Late", "KR", t1, lck);
    await save(t, late, 2, ["Ruler"]);
    await move(t, lck, 2);
    const next = await storedFrom(t, lck, 3);
    expect(next.has("Chovy")).toBe(false);
    expect(next.has("Ruler")).toBe(false);
    expect(next.get("Faker")).toBe(pick("Faker").won - m(0.2));
  });

  test("form moves only a pick who played last week; a coach moves on its own", async () => {
    const { t, lck } = await season(1, ["Ruler", "Faker", "GEN"]);
    await move(t, lck, 2, [
      { name: "Ruler", points: [[10], [10]], played: true },
      { name: "Faker", points: [[0], [0]], played: false },
      { name: "GEN", points: [[10]], played: true },
    ]);
    const next = await storedFrom(t, lck, 3);
    expect(next.get("Ruler")).toBe(pick("Ruler").won + m(0.2));
    expect(next.has("Faker")).toBe(false);
    expect(next.get("GEN")).toBe(pick("GEN").won + m(0.2));
  });

  test("no move at a split's first deadline, nor its last, as the next split starts on fresh prices", async () => {
    const { t, lck } = await season(1, ["Chovy"]);
    expect(await move(t, lck, 1)).toEqual({ moved: null });
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 4) await ctx.db.patch(gameweek._id, { deadline: Date.now() - HOUR });
    });
    expect(await move(t, lck, 4)).toEqual({ moved: null });
    expect((await storedFrom(t, lck, 2)).size).toBe(0);
  });

  test("before the deadline, twice, or form for an unpriced pick is a broken call, said so", async () => {
    const { t, lck } = await season(1, ["Chovy"]);
    await t.run(async (ctx) => {
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number === 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() + HOUR });
    });
    await expect(move(t, lck, 3)).rejects.toThrow("hasn't passed");
    await expect(
      t.mutation(movePrices, {
        season: lck,
        gameweek: 2,
        line: LINE,
        form: [{ team: "T1", role: "mid", handle: "Nobody", teamShare: 1, weekSeriesPoints: [], playedLastWeek: false }],
      }),
    ).rejects.toThrow("no price");
    await move(t, lck, 2);
    await expect(move(t, lck, 2)).rejects.toThrow("already stored");
  });
});
