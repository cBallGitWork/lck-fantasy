// Legend and Rise (spec/08): Split 1's Overall table kept as two groups, and each group's table on Split 2's tab.
import { describe, expect, test } from "vitest";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { LCK, TWO_SPLITS } from "../world/season.fixture";
import { api } from "../_generated/api";
import { keepGroups } from "./overallGroups";
import type { Standings } from "./standings";
import { keepTables } from "./tableStore";
import type { TableGroup } from "./tabs";
import { as, entryOf, finalUpTo, newEntry, passDeadlines, store, storeWeek, tableOf, world } from "./store.setup";

/** Gameweeks 1 and 2 are Split 1, the rest Split 2. Ace, Bea, Cat and Dan score 50, 40, 30 and 20 in Split 1, which
 *  keeps Ace and Bea in Legend; Eve joins in Split 2. In gameweek 3 Cat scores 45, Dan 5, Eve 60, Ace 1 and Bea 2. */
async function split2() {
  const { t, t1, lck } = await world();
  await t.run(async (ctx) => {
    await ctx.db.patch(lck, { splits: TWO_SPLITS });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number >= 3) await ctx.db.patch(gameweek._id, { split: 2 });
  });
  const ace = await entryOf(t, "Ace", "United Kingdom", t1);
  const bea = await entryOf(t, "Bea", "United Kingdom", t1);
  const cat = await entryOf(t, "Cat", "United Kingdom", t1);
  const dan = await entryOf(t, "Dan", "United Kingdom", t1);
  for (const gameweek of [1, 2]) for (const [entry, points] of [[ace, 25], [bea, 20], [cat, 15], [dan, 10]] as const) await storeWeek(t, entry, gameweek, points);
  const keep = (gameweek: number) => t.action((ctx) => keepGroups(ctx, { season: lck, gameweek }));
  await finalUpTo(t, 1);
  await keep(1);
  expect(await t.run((ctx) => ctx.db.query("overallGroups").collect())).toEqual([]);
  await finalUpTo(t, 2);
  await keep(2);
  const eve = await newEntry(t, "Eve", "United Kingdom", t1);
  await t.run((ctx) => ctx.db.patch(eve, { firstGameweek: 3 }));
  await (await as(t, eve)).mutation(store.enterAutoLeagues, { entry: eve });
  for (const [entry, points] of [[ace, 1], [bea, 2], [cat, 45], [dan, 5], [eve, 60]] as const) await storeWeek(t, entry, 3, points);
  const overall = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((league) => league.kind === "overall")!._id;
  const read = async (entry: Id<"entries"> | null, group?: TableGroup): Promise<Standings> => {
    const args = { ...LCK, league: overall, split: 2, ...(group && { group }) };
    return (await tableOf(t, entry === null ? t : await as(t, entry), args))!;
  };
  return { t, lck, overall, ace, bea, cat, dan, eve, keep, read };
}
/** Dan's gameweek 1 as its late page lands, settling the week after gameweek 2: 100 points, not 10. */
async function danLate(t: Awaited<ReturnType<typeof split2>>["t"], dan: Id<"entries">): Promise<void> {
  await t.run(async (ctx) => {
    const row = (await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", dan).eq("gameweek", 1)).unique())!;
    await ctx.db.patch(row._id, { points: 100 });
  });
}
/** Every group kept so far dropped, so a test keeps them again on its own season. */
async function forgetGroups(ctx: MutationCtx): Promise<void> {
  for (const kept of await ctx.db.query("overallGroups").collect()) await ctx.db.delete(kept._id);
}
const shown = (read: Standings) => read.rows.map((row) => [row.teamName, row.rank, row.total, row.split, row.move]);

describe("Legend and Rise (spec/08)", () => {
  test("the top half of Split 1's Overall table is kept as Legend, the rest as Rise, once, as its last gameweek ends", async () => {
    const { t, ace, bea, cat, dan, keep } = await split2();
    await keep(2);
    const kept = await t.run((ctx) => ctx.db.query("overallGroups").collect());
    expect(kept.map(({ entry, group }) => [entry, group])).toEqual([[ace, "legend"], [bea, "legend"], [cat, "rise"], [dan, "rise"]]);
  });

  test("groups are kept as Split 1 ends though Split 2 isn't named yet, as the season's split count says it follows (#1196)", async () => {
    const { t, lck, cat, keep, read } = await split2();
    await t.run(async (ctx) => {
      await forgetGroups(ctx);
      await ctx.db.patch(lck, { splits: TWO_SPLITS.slice(0, 1) });
    });
    await keep(2);
    await t.run((ctx) => ctx.db.patch(lck, { splits: TWO_SPLITS }));
    expect(shown(await read(cat, "legend"))).toEqual([["Ace", 1, 51, 1, null], ["Bea", 2, 42, 2, null]]);
  });

  test("a Split 1 week that settles after the last keeps the groups again from Split 1's finished table, till Split 2's first deadline (#1315)", async () => {
    const { t, ace, bea, cat, dan, keep } = await split2();
    const groups = async () => (await t.run((ctx) => ctx.db.query("overallGroups").collect())).map(({ entry, group }) => [entry, group]);
    await danLate(t, dan);
    await keep(1);
    expect(await groups()).toEqual([[ace, "legend"], [bea, "rise"], [cat, "rise"], [dan, "legend"]]);
  });

  test("from Split 2's first deadline the groups are fixed, though a Split 1 week settles late (#1315)", async () => {
    const { t, ace, bea, cat, dan, keep } = await split2();
    await passDeadlines(t, 3);
    await danLate(t, dan);
    await keep(1);
    const kept = await t.run((ctx) => ctx.db.query("overallGroups").collect());
    expect(kept.map(({ entry, group }) => [entry, group])).toEqual([[ace, "legend"], [bea, "legend"], [cat, "rise"], [dan, "rise"]]);
  });

  test("a Split 1 week stored once Split 2 has points keeps Legend's and Rise's tables too, at the season's totals (#1315)", async () => {
    const { t, lck, overall, dan, keep } = await split2();
    await t.action((ctx) => keepTables(ctx, lck, 3));
    await danLate(t, dan);
    await keep(1);
    await t.action((ctx) => keepTables(ctx, lck, 1));
    const stored = async (group: TableGroup) => (await t.query(api.leagues.tablePage.leagueTablePage, { ...LCK, league: overall, split: 2, group, page: 1 }))!;
    expect(shown(await stored("legend"))).toEqual([["Dan", 1, 115, 5, null], ["Ace", 2, 51, 1, null]]);
    expect(shown(await stored("rise"))).toEqual([["Cat", 1, 75, 45, null], ["Eve", 2, 60, 60, null], ["Bea", 3, 42, 2, null]]);
  });

  test("a season whose Overall stays whole keeps no groups", async () => {
    const { t, lck, keep } = await split2();
    await t.run(async (ctx) => {
      await forgetGroups(ctx);
      const { settings } = (await ctx.db.get(lck))!;
      await ctx.db.patch(lck, { settings: { ...settings, overallSplits: false } });
    });
    await keep(2);
    expect(await t.run((ctx) => ctx.db.query("overallGroups").collect())).toEqual([]);
  });

  test("Split 2 opens on your own group, ranked on season points with Split 2's beside them; one who joins in Split 2 is Rise", async () => {
    const { cat, eve, read } = await split2();
    const rise = await read(cat);
    expect(rise.league).toEqual({ kind: "overall", group: "rise" });
    expect(shown(rise)).toEqual([["Cat", 1, 75, 45, null], ["Eve", 2, 60, 60, null], ["Dan", 3, 25, 5, null]]);
    expect((await read(eve)).league).toEqual({ kind: "overall", group: "rise" });
  });

  test("Legend's table by its group, Legend for a reader with no team, and All is Split 2's whole table", async () => {
    const { cat, read } = await split2();
    expect(shown(await read(cat, "legend"))).toEqual([["Ace", 1, 51, 1, null], ["Bea", 2, 42, 2, null]]);
    expect((await read(null)).league).toEqual({ kind: "overall", group: "legend" });
    const all = await read(cat, "all");
    expect(all.league).toEqual({ kind: "overall", group: "all" });
    expect(shown(all)).toEqual([["Eve", 1, 60, undefined, null], ["Cat", 2, 45, undefined, null], ["Dan", 3, 5, undefined, null], ["Bea", 4, 2, undefined, null], ["Ace", 5, 1, undefined, null]]);
  });

  test("a group's movement is against its table a gameweek earlier in Split 2", async () => {
    const { t, ace, bea, cat, dan, eve, read } = await split2();
    for (const [entry, points] of [[ace, 0], [bea, 20], [cat, 0], [dan, 70], [eve, 0]] as const) await storeWeek(t, entry, 4, points);
    expect(shown(await read(cat))).toEqual([["Dan", 1, 95, 75, 2], ["Cat", 2, 75, 45, -1], ["Eve", 3, 60, 60, -1]]);
  });

  test("other leagues, and Overall in a season whose Overall stays whole, have no groups", async () => {
    const { t, lck, cat, read } = await split2();
    const team = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((league) => league.kind === "team")!._id;
    expect((await tableOf(t, await as(t, cat), { ...LCK, league: team, split: 2 }))?.league).toEqual({ kind: "team", team: "T1" });
    const { settings } = (await t.run((ctx) => ctx.db.get(lck)))!;
    await t.run((ctx) => ctx.db.patch(lck, { settings: { ...settings, overallSplits: false } }));
    const whole = await read(cat);
    expect(whole.league).toEqual({ kind: "overall" });
    expect(whole.rows).toHaveLength(5);
  });
});
