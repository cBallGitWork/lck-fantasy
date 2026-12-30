// A cheer line's top and bottom of a shared private league (spec/14, Lines), read from the league's kept table (#762).
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { LCK } from "../world/season.fixture";
import { as, entryOf, finalUpTo, storeWeek, world, type T } from "../leagues/store.setup";
import { SEASON_TAB } from "../leagues/tabs";
import { sharedPlaces } from "./receiver";

const LEAGUE = "Pub League";

/** Craig's Pub League with Sam and Jo: gameweek 1 is final, Craig first on 50, Sam 40 and Jo last on 20. */
async function pub() {
  const { t, t1 } = await world();
  const [craig, sam, jo] = [await entryOf(t, "Faker Fan", "United Kingdom", t1), await entryOf(t, "Sam's Squad", "United Kingdom", t1), await entryOf(t, "Jo's Team", "United Kingdom", t1)];
  const { league, code } = await (await as(t, craig)).mutation(api.leagues.page.createLeague, { ...LCK, name: LEAGUE, startGameweek: 1 });
  for (const entry of [sam, jo]) await (await as(t, entry)).mutation(api.leagues.page.joinLeague, { ...LCK, code });
  for (const [entry, points] of [[craig, 50], [sam, 40], [jo, 20]] as const) await storeWeek(t, entry, 1, points);
  await finalUpTo(t, 1);
  const keep = () => t.action(internal.leagues.tableStore.keepLeagueTables, { league });
  await keep();
  return { t, craig, sam, jo, league, keep };
}

/** Where `receiver` stands after gameweek 1 in the leagues they share with `sender`. */
const placesOf = (t: T, sender: Id<"entries">, receiver: Id<"entries">) =>
  t.run(async (ctx) => sharedPlaces(ctx, (await ctx.db.get(sender))!, (await ctx.db.get(receiver))!, 1));

describe("top and bottom of a shared private league after the last final gameweek", () => {
  test("first and last on the table counted to it", async () => {
    const { t, craig, sam, jo, league } = await pub();
    const named = { id: league, name: LEAGUE };
    expect(await placesOf(t, sam, craig)).toEqual({ topOf: [named], bottomOf: [] });
    expect(await placesOf(t, sam, jo)).toEqual({ topOf: [], bottomOf: [named] });
    expect(await placesOf(t, craig, sam)).toEqual({ topOf: [], bottomOf: [] });
  });

  test("while the next week's points come in, still as the table stood after the final one", async () => {
    const { t, craig, sam, jo, league, keep } = await pub();
    for (const [entry, points] of [[craig, 0], [sam, 0], [jo, 100]] as const) await storeWeek(t, entry, 2, points);
    await keep();
    const named = { id: league, name: LEAGUE };
    expect(await placesOf(t, sam, craig)).toEqual({ topOf: [named], bottomOf: [] });
    expect(await placesOf(t, sam, jo)).toEqual({ topOf: [], bottomOf: [named] });
  });

  test("a table kept before it held its size a week earlier names no place until it is kept again", async () => {
    const { t, craig, sam, jo, league, keep } = await pub();
    for (const [entry, points] of [[craig, 0], [sam, 0], [jo, 100]] as const) await storeWeek(t, entry, 2, points);
    await keep();
    await t.run(async (ctx) => {
      const built = (await ctx.db.query("leagueTableBuilds").withIndex("by_tab", (q) => q.eq("league", league).eq("tab", SEASON_TAB)).unique())!;
      await ctx.db.patch(built._id, { before: undefined });
    });
    expect(await placesOf(t, sam, jo)).toEqual({ topOf: [], bottomOf: [] });
  });
});
