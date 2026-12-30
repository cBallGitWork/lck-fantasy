import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import { signedInAs } from "../test.setup";
import { LCK, TWO_SPLITS } from "../world/season.fixture";
import type { Standings } from "./standings";
import { LEC_2027, as, entryOf, finalUpTo, make, newEntry, passDeadlines, store, storeWeek, tableOf, world, type T } from "./store.setup";
import { storeMarkets } from "../world/markets";

const page = api.leagues.page;

/** Craig's Pub League with Sam in it; Craig scores 50 then 10, Sam 40 then 30, both weeks final. */
async function pub() {
  const { t, t1, gen, lck } = await world();
  const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
  const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
  const asCraig = await as(t, craig);
  const { league, code } = await asCraig.mutation(page.createLeague, { ...LCK, name: "Pub League", startGameweek: 1 });
  await (await as(t, sam)).mutation(page.joinLeague, { ...LCK, code });
  for (const [gameweek, craigs, sams] of [[1, 50, 40], [2, 10, 30]] as const) {
    await storeWeek(t, craig, gameweek, craigs);
    await storeWeek(t, sam, gameweek, sams);
  }
  await finalUpTo(t, 2);
  return { t, t1, gen, lck, craig, sam, asCraig, league, code };
}

describe("a league's table from stored gameweeks (spec/08, Tables; The Leagues page)", () => {
  test("ranked on total points, with the week's points, movement since the week before and the chase tag on your own row", async () => {
    const { t, craig, sam, asCraig, league, code } = await pub();
    expect(await tableOf(t, asCraig, { ...LCK, league })).toEqual({
      league: { kind: "private", name: "Pub League", startGameweek: 1, role: "maker", code },
      week: 2,
      rows: [
        { entry: sam, rank: 1, move: 1, teamName: "Sam's Squad", manager: null, country: "South Korea", week: 30, total: 70, mine: false, hasTier: true, chase: null },
        { entry: craig, rank: 2, move: -1, teamName: "Faker Fan", manager: null, country: "United Kingdom", week: 10, total: 60, mine: true, hasTier: true, chase: { kind: "chasing", points: 10, rank: 1 } },
      ],
    });
  });

  test("anyone with the address reads the table, but only a member gets the code", async () => {
    const { t, t1, league } = await pub();
    const jo = await entryOf(t, "Jo's Team", "United Kingdom", t1);
    const asJo = await tableOf(t, (await as(t, jo)), { ...LCK, league });
    expect(asJo?.league).toEqual({ kind: "private", name: "Pub League", startGameweek: 1, role: "visitor" });
    expect(asJo?.rows.map((row) => row.mine)).toEqual([false, false]);
    expect((await tableOf(t, t, { ...LCK, league }))?.league).not.toHaveProperty("code");
    expect((await tableOf(t, (await signedInAs(t, "account-nobody")), { ...LCK, league }))?.rows).toHaveLength(2);
  });

  test("an address naming no league reads as none, never an error (plate.md, States: Empty)", async () => {
    const { t, asCraig } = await pub();
    expect(await tableOf(t, asCraig, { ...LCK, league: "nobody" })).toBeNull();
  });

  test("a league's address works in its own region alone (spec/16)", async () => {
    const { t, t1 } = await world();
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const caps = await newEntry(t, "Caps Lock", "Germany", t1, lec);
    const { league } = await make(t, caps, "Kneipe");
    const asCaps = await as(t, caps);
    expect(await tableOf(t, asCaps, { ...LCK, league })).toBeNull();
    expect((await tableOf(t, asCaps, { ...LCK, competition: "LEC", league }))?.league).toMatchObject({ kind: "private", name: "Kneipe" });
  });

  // #758: points are stored a page of managers at a time, so a week is part-way in between two pages.
  test("a week part-way through being stored isn't counted: the table stays on the last complete week until its last page is in", async () => {
    const { t, t1, lck, craig, asCraig, league } = await pub();
    await passDeadlines(t, 3);
    for (let i = 0; i < ENTRIES_PER_PAGE; i++) await newEntry(t, `Manager ${i}`, "United Kingdom", t1);
    const table = async () => (await tableOf(t, asCraig, { ...LCK, league }))!;
    const before = await table();
    expect(before).toMatchObject({ week: 3, rows: [{ week: 0, total: 70 }, { week: 0, total: 60 }] });

    const page = (cursor: string | null) => t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: lck, gameweek: 3, cursor });
    const first = await page(null);
    expect(first.isDone).toBe(false);
    expect(await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", craig).eq("gameweek", 3)).unique())).not.toBeNull();
    expect(await table()).toEqual(before);

    const second = await page(first.continueCursor);
    expect(second.isDone).toBe(true);
    await t.mutation(internal.gameweeks.finishWeek.endWeek, { season: lck, gameweek: 3, counted: [], last: false, tally: second.tally });
    expect(await table()).toMatchObject({ week: 3, rows: [{ total: 70 }, { total: 60 }] });
  });

  test("Week stays on the last week until the next deadline, then shows the new one at 0, ranks as they stood, until it is scored", async () => {
    const { t, craig, sam, asCraig, league } = await pub();
    const table = async (split?: number) => (await tableOf(t, asCraig, { ...LCK, league, split }))!;
    const shown = ({ week, rows }: Standings) => [week, ...rows.map((row) => [row.teamName, row.rank, row.week, row.total, row.move])];
    await passDeadlines(t, 2);
    expect(shown(await table())).toEqual([2, ["Sam's Squad", 1, 30, 70, 1], ["Faker Fan", 2, 10, 60, -1]]);
    await passDeadlines(t, 3);
    expect(shown(await table())).toEqual([3, ["Sam's Squad", 1, 0, 70, 1], ["Faker Fan", 2, 0, 60, -1]]);
    await storeWeek(t, craig, 3, 40);
    await storeWeek(t, sam, 3, 5);
    expect(shown(await table())).toEqual([3, ["Faker Fan", 1, 40, 100, 1], ["Sam's Squad", 2, 5, 75, -1]]);
  });

  describe("the Captain column (spec/08, The Leagues page)", () => {
    const pick = (t: T, entry: Id<"entries">, slot: "mid" | "bot", handle: string) =>
      t.run((ctx) => ctx.db.insert("picks", { entry, gameweek: 3, slot, team: "T1", role: slot, handle, captain: true, buyPrice: 0 }));

    test("each manager's Captain once the deadline has passed, both under Double Captain, and nothing before it", async () => {
      const { t, craig, sam } = await pub();
      await pick(t, craig, "mid", "Faker");
      await pick(t, craig, "bot", "Peyz");
      await pick(t, sam, "mid", "Faker");
      const read = () => t.query(api.leagues.standings.weekCaptains, { ...LCK, gameweek: 3, entries: [craig, sam] });
      await passDeadlines(t, 2);
      expect(await read()).toBeNull();
      await passDeadlines(t, 3);
      expect(await read()).toEqual([
        { entry: craig, captains: [{ team: "T1", id: "Faker", name: "Faker" }, { team: "T1", id: "Peyz", name: "Peyz" }] },
        { entry: sam, captains: [{ team: "T1", id: "Faker", name: "Faker" }] },
      ]);
      // Moved to Gen.G from gameweek 3 with neither squad saved since, he is Gen.G's in the column (#1076).
      await t.run(async (ctx) => {
        const { season, role, handle, won } = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Faker")!;
        await ctx.db.insert("prices", { season, fromGameweek: 3, team: "GEN", role, handle, won, setBy: "admin" });
        await storeMarkets(ctx, season);
      });
      expect((await read())![1]).toEqual({ entry: sam, captains: [{ team: "GEN", id: "Faker", name: "Faker" }] });
      // Renamed, he shows under his new name, his id still the handle he was picked by (#1078).
      await t.run((ctx) => ctx.db.insert("players", { handle: "Peyz", oeId: "oe-peyz", name: "Peyzor" }));
      expect((await read())![0]!.captains[1]).toEqual({ team: "T1", id: "Peyz", name: "Peyzor" });
    });

    test("more than a page of managers at once is refused", async () => {
      const { t, craig } = await pub();
      const entries = Array.from({ length: ENTRIES_PER_PAGE + 1 }, () => craig);
      await expect(t.query(api.leagues.standings.weekCaptains, { ...LCK, gameweek: 3, entries })).rejects.toThrow("the most is");
    });
  });

  // Craig, 23 Dec 2026, over 28 Nov's no table until gameweek 1 is final.
  test("a league has a table from gameweek 1's first final series, with no tier until the week is final (spec/08, Overall tiers)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const asCraig = await as(t, craig);
    const { league } = await asCraig.mutation(page.createLeague, { ...LCK, name: "Pub League", startGameweek: 1 });
    await finalUpTo(t, 0);
    const table = () => tableOf(t, asCraig, { ...LCK, league });
    expect(await table()).toMatchObject({ week: null, rows: [] });
    await storeWeek(t, craig, 1, 19);
    expect(await table()).toMatchObject({ week: 1, rows: [{ rank: 1, week: 19, total: 19, move: null, hasTier: false }] });
    await finalUpTo(t, 1);
    expect(await table()).toMatchObject({ week: 1, rows: [{ rank: 1, hasTier: true }] });
  });

  test("a late joiner is on the table with their first gameweek's points: weeks before it count 0, no movement, and no tier until it is final", async () => {
    const { t, t1, asCraig, league, code } = await pub();
    const jo = await newEntry(t, "Jo's Team", "United Kingdom", t1);
    await t.run((ctx) => ctx.db.patch(jo, { firstGameweek: 3 }));
    await (await as(t, jo)).mutation(store.enterAutoLeagues, { entry: jo });
    await (await as(t, jo)).mutation(page.joinLeague, { ...LCK, code });
    const rows = async () => (await tableOf(t, asCraig, { ...LCK, league }))!.rows;
    expect((await rows()).map((row) => row.teamName)).toEqual(["Sam's Squad", "Faker Fan"]);

    await t.run((ctx) => ctx.db.patch(jo, { firstGameweek: 2 }));
    await storeWeek(t, jo, 2, 80);
    for (const last of [1, 2]) {
      await finalUpTo(t, last);
      expect((await rows()).map((row) => [row.teamName, row.rank, row.total, row.move, row.hasTier])).toEqual([
        ["Jo's Team", 1, 80, null, last === 2],
        ["Sam's Squad", 2, 70, 0, true],
        ["Faker Fan", 3, 60, -2, true],
      ]);
    }
  });

  test("a late joiner ranked on the table a gameweek earlier has movement on the next", async () => {
    const { t, t1, craig, sam, asCraig, league, code } = await pub();
    const jo = await newEntry(t, "Jo's Team", "United Kingdom", t1);
    await t.run((ctx) => ctx.db.patch(jo, { firstGameweek: 2 }));
    await (await as(t, jo)).mutation(store.enterAutoLeagues, { entry: jo });
    await (await as(t, jo)).mutation(page.joinLeague, { ...LCK, code });
    await storeWeek(t, jo, 2, 80);
    for (const [entry, points] of [[craig, 40], [sam, 5], [jo, 0]] as const) await storeWeek(t, entry, 3, points);
    const rows = (await tableOf(t, asCraig, { ...LCK, league }))!.rows;
    expect(rows.map((row) => [row.teamName, row.rank, row.total, row.move])).toEqual([
      ["Faker Fan", 1, 100, 2],
      ["Jo's Team", 2, 80, -1],
      ["Sam's Squad", 3, 75, -1],
    ]);
  });

  test("a split's tab counts only its weeks, and a private league counts from its first gameweek", async () => {
    const { t, lck, craig, sam, asCraig, league } = await pub();
    const later = await asCraig.mutation(page.createLeague, { ...LCK, name: "From Two", startGameweek: 2 });
    await (await as(t, sam)).mutation(page.joinLeague, { ...LCK, code: later.code });
    await t.run(async (ctx) => {
      await ctx.db.patch(lck, { splits: TWO_SPLITS });
      for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number >= 3) await ctx.db.patch(gameweek._id, { split: 2 });
    });
    await storeWeek(t, craig, 3, 25);
    await storeWeek(t, sam, 3, 5);
    const split2 = (await tableOf(t, asCraig, { ...LCK, league, split: 2 }))!;
    expect(split2.rows.map((row) => [row.teamName, row.total, row.move])).toEqual([["Faker Fan", 25, null], ["Sam's Squad", 5, null]]);
    expect((await tableOf(t, asCraig, { ...LCK, league, split: 1 }))?.week).toBe(2);
    const fromTwo = (await tableOf(t, asCraig, { ...LCK, league: later.league, split: 1 }))!;
    expect(fromTwo.rows.map((row) => [row.teamName, row.total, row.move])).toEqual([["Sam's Squad", 30, null], ["Faker Fan", 10, null]]);
  });

  test("Overall has no chase tag; a team league names its team by code", async () => {
    const { t, craig, asCraig } = await pub();
    const leagues = await t.run((ctx) => ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", craig)).collect());
    const kinds = await t.run(async (ctx) => Promise.all(leagues.map(async (row) => (await ctx.db.get(row.league))!)));
    const overall = kinds.find((league) => league.kind === "overall")!;
    const team = kinds.find((league) => league.kind === "team")!;
    const overallRows = (await tableOf(t, asCraig, { ...LCK, league: overall._id }))!.rows;
    expect(overallRows.find((row) => row.mine)).toMatchObject({ rank: 2, chase: null });
    expect((await tableOf(t, asCraig, { ...LCK, league: team._id }))?.league).toEqual({ kind: "team", team: "T1" });
  });
});
