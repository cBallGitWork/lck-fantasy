import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { gameweekOf } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import { signedInAs } from "../test.setup";
import { LCK, TWO_SPLITS } from "../world/season.fixture";
import { keepGroups } from "./overallGroups";
import type { Standings } from "./standings";
import type { TableGroup } from "./tabs";
import { LEC_2027, as, entryOf, make, newEntry, passDeadlines, store, world, type T } from "./store.setup";

const standings = api.leagues.standings.leagueStandings;
const page = api.leagues.page;

/** An entry's stored gameweek, the last the week waited for: its points, level with everyone on the tie chain's steps. */
const storeWeek = (t: T, entry: Id<"entries">, gameweek: number, points: number) =>
  t.run(async (ctx) => {
    const { season } = (await ctx.db.get(entry))!;
    await ctx.db.insert("entryGameweeks", { season, entry, gameweek, points, hitPoints: 0, state: "final", transfers: 0, captainPoints: 0, teamValue: 0 });
    await ctx.db.patch((await gameweekOf(ctx, season, gameweek))._id, { pointsIn: true });
  });

/** Gameweeks up to `last` final, the rest to come. */
const finalUpTo = (t: T, last: number) =>
  t.run(async (ctx) => {
    for (const gameweek of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(gameweek._id, { state: gameweek.number <= last ? "final" : "toCome" });
  });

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
    const { craig, sam, asCraig, league, code } = await pub();
    expect(await asCraig.query(standings, { ...LCK, league })).toEqual({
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
    const asJo = await (await as(t, jo)).query(standings, { ...LCK, league });
    expect(asJo?.league).toEqual({ kind: "private", name: "Pub League", startGameweek: 1, role: "visitor" });
    expect(asJo?.rows.map((row) => row.mine)).toEqual([false, false]);
    expect((await t.query(standings, { ...LCK, league }))?.league).not.toHaveProperty("code");
    expect((await (await signedInAs(t, "account-nobody")).query(standings, { ...LCK, league }))?.rows).toHaveLength(2);
  });

  test("an address naming no league reads as none, never an error (plate.md, States: Empty)", async () => {
    const { asCraig } = await pub();
    expect(await asCraig.query(standings, { ...LCK, league: "nobody" })).toBeNull();
  });

  test("a league's address works in its own region alone (spec/16)", async () => {
    const { t, t1 } = await world();
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const caps = await newEntry(t, "Caps Lock", "Germany", t1, lec);
    const { league } = await make(t, caps, "Kneipe");
    const asCaps = await as(t, caps);
    expect(await asCaps.query(standings, { ...LCK, league })).toBeNull();
    expect((await asCaps.query(standings, { ...LCK, competition: "LEC", league }))?.league).toMatchObject({ kind: "private", name: "Kneipe" });
  });

  // #758: points are stored a page of managers at a time, so a week is part-way in between two pages.
  test("a week part-way through being stored isn't counted: the table stays on the last complete week until its last page is in", async () => {
    const { t, t1, lck, craig, asCraig, league } = await pub();
    await passDeadlines(t, 3);
    for (let i = 0; i < ENTRIES_PER_PAGE; i++) await newEntry(t, `Manager ${i}`, "United Kingdom", t1);
    const table = async () => (await asCraig.query(standings, { ...LCK, league }))!;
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
    const table = async (split?: number) => (await asCraig.query(standings, { ...LCK, league, split }))!;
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
    const table = () => asCraig.query(standings, { ...LCK, league });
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
    const rows = async () => (await asCraig.query(standings, { ...LCK, league }))!.rows;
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
    const rows = (await asCraig.query(standings, { ...LCK, league }))!.rows;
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
    await t.run((ctx) => ctx.db.insert("gameweeks", { season: lck, number: 5, split: 2, deadline: Date.now(), state: "final" }));
    await storeWeek(t, craig, 5, 25);
    await storeWeek(t, sam, 5, 5);
    const split2 = (await asCraig.query(standings, { ...LCK, league, split: 2 }))!;
    expect(split2.rows.map((row) => [row.teamName, row.total, row.move])).toEqual([["Faker Fan", 25, null], ["Sam's Squad", 5, null]]);
    expect((await asCraig.query(standings, { ...LCK, league, split: 1 }))?.week).toBe(2);
    const fromTwo = (await asCraig.query(standings, { ...LCK, league: later.league, split: 1 }))!;
    expect(fromTwo.rows.map((row) => [row.teamName, row.total, row.move])).toEqual([["Sam's Squad", 30, null], ["Faker Fan", 10, null]]);
  });

  describe("Legend and Rise (spec/08)", () => {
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
      await finalUpTo(t, 2);
      const keep = (gameweek: number) => t.action((ctx) => keepGroups(ctx, { season: lck, gameweek }));
      await keep(1);
      expect(await t.run((ctx) => ctx.db.query("overallGroups").collect())).toEqual([]);
      await keep(2);
      const eve = await newEntry(t, "Eve", "United Kingdom", t1);
      await t.run((ctx) => ctx.db.patch(eve, { firstGameweek: 3 }));
      await (await as(t, eve)).mutation(store.enterAutoLeagues, { entry: eve });
      for (const [entry, points] of [[ace, 1], [bea, 2], [cat, 45], [dan, 5], [eve, 60]] as const) await storeWeek(t, entry, 3, points);
      const overall = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((league) => league.kind === "overall")!._id;
      const read = async (entry: Id<"entries"> | null, group?: TableGroup): Promise<Standings> => {
        const args = { ...LCK, league: overall, split: 2, ...(group && { group }) };
        return (await (entry === null ? t.query(standings, args) : (await as(t, entry)).query(standings, args)))!;
      };
      return { t, lck, ace, bea, cat, dan, eve, keep, read };
    }
    const shown = (read: Standings) => read.rows.map((row) => [row.teamName, row.rank, row.total, row.split, row.move]);

    test("the top half of Split 1's Overall table is kept as Legend, the rest as Rise, once, as its last gameweek ends", async () => {
      const { t, ace, bea, cat, dan, keep } = await split2();
      await keep(2);
      const kept = await t.run((ctx) => ctx.db.query("overallGroups").collect());
      expect(kept.map(({ entry, group }) => [entry, group])).toEqual([[ace, "legend"], [bea, "legend"], [cat, "rise"], [dan, "rise"]]);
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
      expect((await (await as(t, cat)).query(standings, { ...LCK, league: team, split: 2 }))?.league).toEqual({ kind: "team", team: "T1" });
      const { settings } = (await t.run((ctx) => ctx.db.get(lck)))!;
      await t.run((ctx) => ctx.db.patch(lck, { settings: { ...settings, overallSplits: false } }));
      const whole = await read(cat);
      expect(whole.league).toEqual({ kind: "overall" });
      expect(whole.rows).toHaveLength(5);
    });
  });

  test("Overall has no chase tag; a team league names its team by code", async () => {
    const { t, craig, asCraig } = await pub();
    const leagues = await t.run((ctx) => ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", craig)).collect());
    const kinds = await t.run(async (ctx) => Promise.all(leagues.map(async (row) => (await ctx.db.get(row.league))!)));
    const overall = kinds.find((league) => league.kind === "overall")!;
    const team = kinds.find((league) => league.kind === "team")!;
    const overallRows = (await asCraig.query(standings, { ...LCK, league: overall._id }))!.rows;
    expect(overallRows.find((row) => row.mine)).toMatchObject({ rank: 2, chase: null });
    expect((await asCraig.query(standings, { ...LCK, league: team._id }))?.league).toEqual({ kind: "team", team: "T1" });
  });
});
