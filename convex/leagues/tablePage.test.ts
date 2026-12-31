import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { gameweekOf } from "../gameweeks/gameweek";
import { pendingJobs, signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { as, entryOf, everyOffTable, keepAllTables, patchSettings, world, type T } from "./store.setup";
import { ROWS_PER_WRITE } from "./tableStore";
import { SEASON_TAB, tabTable } from "./tabs";
import { tierGaps } from "./tiers";
import { sharedPlaces } from "../following/receiver";

const tablePage = api.leagues.tablePage.leagueTablePage;
const page = api.leagues.page;

/** An entry's stored gameweek, the last the week waited for: its points, level with everyone on the tie chain's steps. */
const storeWeek = (t: T, entry: Id<"entries">, gameweek: number, points: number) =>
  t.run(async (ctx) => {
    const { season } = (await ctx.db.get(entry))!;
    await ctx.db.insert("entryGameweeks", { season, entry, gameweek, points, hitPoints: 0, state: "final", transfers: 0, captainPoints: 0, teamValue: 0 });
    await ctx.db.patch((await gameweekOf(ctx, season, gameweek))._id, { pointsIn: true, state: "final" });
  });

/** Craig's Pub League with Sam and Jo in it; Craig scores 50 then 10, Sam 40 then 30, Jo 20 then 20. */
async function pub() {
  const { t, t1, gen } = await world();
  const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
  const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
  const jo = await entryOf(t, "Jo's Team", "United Kingdom", t1);
  const asCraig = await as(t, craig);
  const { league, code } = await asCraig.mutation(page.createLeague, { ...LCK, name: "Pub League", startGameweek: 1 });
  for (const entry of [sam, jo]) await (await as(t, entry)).mutation(page.joinLeague, { ...LCK, code });
  for (const [gameweek, craigs, sams, jos] of [[1, 50, 40, 20], [2, 10, 30, 20]] as const) {
    await storeWeek(t, craig, gameweek, craigs);
    await storeWeek(t, sam, gameweek, sams);
    await storeWeek(t, jo, gameweek, jos);
  }
  await keepAllTables(t);
  return { t, craig, sam, jo, asCraig, league, code };
}

describe("a league's table kept and read a page at a time (#762; spec/08, The Leagues page)", () => {
  test("a page shows the table: ranks, moves, the week, the totals and your chase tag", async () => {
    const { craig, sam, jo, asCraig, league } = await pub();
    const read = (await asCraig.query(tablePage, { ...LCK, league, page: 1 }))!;
    expect(read).toMatchObject({ size: 3, runs: [read.rows] });
    expect(read.rows.map((row) => [row.entry, row.rank, row.move, row.week, row.total])).toEqual([[sam, 1, 1, 30, 70], [craig, 2, -1, 10, 60], [jo, 3, 0, 20, 40]]);
    expect(read.rows.find((row) => row.entry === craig)).toMatchObject({ chase: { kind: "chasing", points: 10, rank: 1 } });
    // With no page asked, only your own row comes, for your rank alone.
    expect((await asCraig.query(tablePage, { ...LCK, league }))!).toMatchObject({ size: 3, runs: [], rows: [{ entry: craig, rank: 2 }] });
  });

  test("another manager's row comes with yours where it is asked, for their rank on their page", async () => {
    const { t, sam, jo, league } = await pub();
    const read = (await (await as(t, jo)).query(tablePage, { ...LCK, league, entry: sam }))!;
    expect(read.rows.map((row) => [row.entry, row.rank, row.mine])).toEqual([[jo, 3, true], [sam, 1, false]]);
  });

  test("with a table, the maker's members to remove off it are only a manager new to the game whose first gameweek hasn't counted (#1055)", async () => {
    const { t, craig, asCraig, league, code } = await pub();
    const t1 = (await t.run((ctx) => ctx.db.get(craig)))!.favouriteTeam;
    const kim = await entryOf(t, "Kim's Kings", "South Korea", t1);
    await t.run((ctx) => ctx.db.patch(kim, { firstGameweek: 3 }));
    await (await as(t, kim)).mutation(page.joinLeague, { ...LCK, code });
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league });
    expect(await everyOffTable(asCraig, { ...LCK, league })).toEqual([{ entry: kim, teamName: "Kim's Kings", country: "South Korea" }]);
  });

  test("a manager who joins or is removed changes the table once its keeping, booked then, has run", async () => {
    const { t, craig, jo, asCraig, league, code } = await pub();
    const t1 = (await t.run((ctx) => ctx.db.get(craig)))!.favouriteTeam;
    const kim = await entryOf(t, "Kim's Kings", "South Korea", t1);
    await storeWeek(t, kim, 1, 90);
    await storeWeek(t, kim, 2, 0);
    await (await as(t, kim)).mutation(page.joinLeague, { ...LCK, code });
    await asCraig.mutation(page.removeFromLeague, { ...LCK, league, member: jo });
    expect((await pendingJobs(t, "keepLeagueTables")).length).toBeGreaterThan(0);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league });
    const read = (await asCraig.query(tablePage, { ...LCK, league, page: 1 }))!;
    expect(read.rows.map((row) => [row.teamName, row.rank])).toEqual([["Kim's Kings", 1], ["Sam's Squad", 2], ["Faker Fan", 3]]);
    expect((await asCraig.query(page.myLeagues, LCK))!.leagues.find((one) => one.id === league)).toMatchObject({ size: 3 });
  });

  test("a deleted league takes its kept tables with it", async () => {
    const { t, asCraig, league } = await pub();
    await asCraig.mutation(page.deleteLeague, { ...LCK, league });
    await t.finishAllScheduledFunctions(() => {});
    expect(await keptOf(t, league)).toEqual([0, 0]);
  });

  test("a keeping that died part-way leaves rows the next keeping drops", async () => {
    const { t, craig, asCraig, league } = await pub();
    const { season } = (await t.run((ctx) => ctx.db.get(craig)))!;
    const build = "0000000000000001-dead";
    await t.run((ctx) => ctx.db.insert("leagueRows", { season, league, tab: SEASON_TAB, build, entry: craig, rank: 1, move: null, week: 0, total: 0 }));
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league });
    expect(await t.run(async (ctx) => (await ctx.db.query("leagueRows").collect()).filter((row) => row.build === build).length)).toBe(0);
    expect((await asCraig.query(tablePage, { ...LCK, league, page: 1 }))!.size).toBe(3);
  });
});

describe("a team deleted while its league's table is kept (#1148; spec/12: Delete erases at once)", () => {
  /** A keeping of Pub League's season table by hand, its members read before Jo deletes her account: `deleteAt` says
   *  whether that lands before its rows are written or between the write and the swap. */
  async function keepAround(deleteAt: "beforeStore" | "beforeSwap") {
    const { t, craig, sam, jo, asCraig, league } = await pub();
    const { season } = (await t.run((ctx) => ctx.db.get(craig)))!;
    const needs = await t.query(internal.leagues.tableStore.tablesNeeds, { season });
    const { members } = await t.query(internal.leagues.tableStore.membersPage, { season, league, paginationOpts: { numItems: 10, cursor: null } });
    const tab = needs.otherTabs.find((one) => one.key === SEASON_TAB)!;
    const { upTo, rows, before } = tabTable(members, needs.gameweeks, tab, 1, new Set(needs.legend));
    const builtAt = Date.now() + 1;
    const build = { season, league, tab: SEASON_TAB, build: `${String(builtAt).padStart(16, "0")}-race` };
    const deleteJo = async () => (await as(t, jo)).mutation(api.settings.page.deleteAccount, {});
    if (deleteAt === "beforeStore") await deleteJo();
    await t.mutation(internal.leagues.tableStore.storeRows, { ...build, rows: rows.map(({ entryId, ...row }) => ({ ...row, entry: entryId as Id<"entries"> })) });
    if (deleteAt === "beforeSwap") await deleteJo();
    await t.mutation(internal.leagues.tableStore.swapTable, { ...build, builtAt, upTo, size: rows.length, members: members.length, before });
    const read = (await asCraig.query(tablePage, { ...LCK, league, page: 1 }))!;
    expect(read.rows.map((row) => row.entry)).toEqual([sam, craig]);
    expect(await t.run(async (ctx) => (await ctx.db.query("leagueRows").collect()).filter((row) => row.entry === jo))).toEqual([]);
  }

  test("before its row is written, the new table never holds it", () => keepAround("beforeStore"));

  test("between its row written and the table swapped, the row goes with it", () => keepAround("beforeSwap"));
});

/** Ranks `first` to `last`, as a page holds them. */
const ranks = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

/** A league's kept rows and tables, counted. */
const keptOf = (t: T, league: Id<"leagues">) =>
  t.run(async (ctx) => [(await ctx.db.query("leagueRows").collect()).filter((row) => row.league === league).length, (await ctx.db.query("leagueTableBuilds").collect()).filter((row) => row.league === league).length]);

/** `count` managers in a season, each with gameweek 1 stored, the first scoring most, unless `counted` is false and no
 *  gameweek has counted; each in Overall, and the first `inLeague` also in South Korea's league and a private league
 *  the first made. Written straight to the store, a batch a run. */
async function crowd(count: number, inLeague: number, counted = true) {
  const { t, t1 } = await world({ transactionLimits: true });
  const { season, leagues } = await t.run(async (ctx) => {
    const season = (await ctx.db.query("seasons").first())!._id;
    const overall = await ctx.db.insert("leagues", { season, kind: "overall" });
    const korea = await ctx.db.insert("leagues", { season, kind: "country", country: "South Korea" });
    if (counted) await ctx.db.patch((await gameweekOf(ctx, season, 1))._id, { pointsIn: true, state: "final" });
    return { season, leagues: { overall, korea } };
  });
  const entries: Id<"entries">[] = [];
  const BATCH = 250;
  let pub: Id<"leagues"> | null = null;
  for (let from = 0; from < count; from += BATCH) {
    entries.push(
      ...(await t.run(async (ctx) => {
        const made: Id<"entries">[] = [];
        for (let i = from; i < Math.min(count, from + BATCH); i++) {
          const manager = await ctx.db.insert("managers", { account: `account-${i}`, country: "South Korea", agreed: { at: 0, version: "test" } });
          const entry = await ctx.db.insert("entries", { manager, season, teamName: `Team ${i}`, favouriteTeam: t1, firstGameweek: 1, bank: 0 });
          if (counted) await ctx.db.insert("entryGameweeks", { season, entry, gameweek: 1, points: count - i, hitPoints: 0, state: "final", transfers: 0, captainPoints: 0, teamValue: 0 });
          await ctx.db.insert("leagueEntries", { league: leagues.overall, entry });
          if (i < inLeague) {
            pub ??= await ctx.db.insert("leagues", { season, kind: "private", name: "Everyone's League", code: "EVERY-1", maker: entry, startGameweek: 1 });
            await ctx.db.insert("leagueEntries", { league: leagues.korea, entry });
            await ctx.db.insert("leagueEntries", { league: pub, entry });
          }
          made.push(entry);
        }
        return made;
      })),
    );
  }
  return { t, season, entries, leagues: { ...leagues, pub: pub! } };
}

describe("a table of thousands loads, Convex's limits on (#762)", () => {
  test("Overall with 10,000 managers: page 1 is 1st to 50th wherever yours is, a later page, and your rank", { timeout: 600_000 }, async () => {
    const { t, leagues } = await crowd(10_000, 0);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.overall });
    const asDeep = signedInAs(t, "account-8999");
    const first = (await asDeep.query(tablePage, { ...LCK, league: leagues.overall, page: 1 }))!;
    expect(first.size).toBe(10_000);
    expect(first.runs.map((run) => run.map((row) => row.rank))).toEqual([ranks(1, 50)]);
    // Yours is on no row of page 1, and still comes with it, for your rank.
    expect(first.rows.find((row) => row.mine)).toMatchObject({ rank: 9000, teamName: "Team 8999", total: 1001, hasTier: true });
    const last = (await asDeep.query(tablePage, { ...LCK, league: leagues.overall, page: 200 }))!;
    expect(last.runs[0]!.map((row) => row.rank)).toEqual(ranks(9_951, 10_000));
    // Its size is the count kept with it, never every member read.
    expect((await asDeep.query(page.myLeagues, LCK))!.leagues.find((one) => one.kind === "overall")).toMatchObject({ size: 10_000 });
  });

  test("a country league and a private league of 2,000 each load the same way", { timeout: 600_000 }, async () => {
    const { t, leagues } = await crowd(2_000, 2_000);
    const asOne = signedInAs(t, "account-1500");
    for (const league of [leagues.korea, leagues.pub]) {
      await t.action(internal.leagues.tableStore.keepLeagueTables, { league });
      const read = (await asOne.query(tablePage, { ...LCK, league, page: 1 }))!;
      expect(read.size).toBe(2_000);
      expect(read.runs.map((run) => run.map((row) => row.rank))).toEqual([ranks(1, 50)]);
      expect(read.rows.find((row) => row.mine)).toMatchObject({ rank: 1501, chase: { kind: "chasing", points: 1, rank: 1500 } });
    }
  });

  test("a private league of 200, yours 14th: page 1 is 1st to 50th, also for a tab still open that asks for it in `full`, and in a season stored with the old cut", { timeout: 600_000 }, async () => {
    const { t, season, leagues } = await crowd(200, 200);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.pub });
    const as14th = signedInAs(t, "account-13");
    const page1 = async (full?: boolean) => (await as14th.query(tablePage, { ...LCK, league: leagues.pub, page: 1, full }))!.runs.map((run) => run.map((row) => row.rank));
    expect([await page1(), await page1(false), await page1(true)]).toEqual([[ranks(1, 50)], [ranks(1, 50)], [ranks(1, 50)]]);
    await patchSettings(t, season, { leagueTablePage: { pageSize: 50, top: 5, around: 2 } });
    expect(await page1()).toEqual([ranks(1, 50)]);
  });

  test("Points of 2,000: your Overall rank with both tier gaps, read from the rows at the tier lines", { timeout: 600_000 }, async () => {
    const { t, season, leagues } = await crowd(2_000, 0);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.overall });
    const read = (await signedInAs(t, "account-1500").query(tablePage, { ...LCK, league: leagues.overall }))!;
    expect(read).toMatchObject({ size: 2_000, runs: [], rows: [{ rank: 1501, total: 500, mine: true }] });
    // Rank r scores 2,001 − r, so the gaps are the ranks between, as the table read whole works them out.
    const { tierCutoffs } = (await t.run((ctx) => ctx.db.get(season)))!.settings;
    const whole = Array.from({ length: 2_000 }, (_, i) => ({ entryId: `e${i + 1}`, rank: i + 1, total: 2_000 - i }));
    expect(read.tierGaps).toEqual(tierGaps(whole, "e1501", tierCutoffs));
    expect(read.tierGaps?.promote?.points).toBeGreaterThan(0);
  });

  test("a cheer's top and bottom of a shared private league of 2,000", { timeout: 600_000 }, async () => {
    const { t, entries, leagues } = await crowd(2_000, 2_000);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.pub });
    const places = (sender: number, receiver: number) =>
      t.run(async (ctx) => sharedPlaces(ctx, (await ctx.db.get(entries[sender]!))!, (await ctx.db.get(entries[receiver]!))!, 1));
    const named = { id: leagues.pub, name: "Everyone's League" };
    expect(await places(1_000, 0)).toEqual({ topOf: [named], bottomOf: [] });
    expect(await places(0, 1_999)).toEqual({ topOf: [], bottomOf: [named] });
    expect(await places(0, 1_000)).toEqual({ topOf: [], bottomOf: [] });
  });

  test("a private league of 2,000 with no counted gameweek opens for its maker, who removes a member (#1169)", { timeout: 600_000 }, async () => {
    const { t, entries, leagues } = await crowd(2_000, 2_000, false);
    // Made and joined, its table is kept with no rows, so every member is off it.
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.pub });
    const maker = signedInAs(t, "account-0");
    expect((await maker.query(tablePage, { ...LCK, league: leagues.pub, page: 1 }))!.size).toBe(0);
    expect(await everyOffTable(maker, { ...LCK, league: leagues.pub })).toHaveLength(1_999);
    await maker.mutation(page.removeFromLeague, { ...LCK, league: leagues.pub, member: entries[1_000]! });
    const off = await everyOffTable(maker, { ...LCK, league: leagues.pub });
    expect([off.length, off.some((one) => one.entry === entries[1_000])]).toEqual([1_998, false]);
  });

  test("a private league of 2,000 is deleted, its kept rows a batch at a time", { timeout: 600_000 }, async () => {
    const { t, leagues } = await crowd(2_000, 2_000);
    await t.action(internal.leagues.tableStore.keepLeagueTables, { league: leagues.pub });
    expect((await keptOf(t, leagues.pub))[0]).toBeGreaterThan(ROWS_PER_WRITE);
    await signedInAs(t, "account-0").mutation(page.deleteLeague, { ...LCK, league: leagues.pub });
    await t.finishAllScheduledFunctions(() => {});
    expect(await keptOf(t, leagues.pub)).toEqual([0, 0]);
  });
});
