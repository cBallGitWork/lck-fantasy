import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { setWriteLimit } from "../signIn/writeLimits.setup";
import { signedInAs } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { as, entryOf, everyOffTable, keepAllTables, passDeadlines, setLeagueCaps, store, storeWeek, world } from "./store.setup";

const page = api.leagues.page;

/** Craig's Pub League with Sam in it. */
async function pub() {
  const { t, t1, gen, lck } = await world();
  const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
  const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
  const asCraig = await as(t, craig);
  const asSam = await as(t, sam);
  const { league, code } = await asCraig.mutation(page.createLeague, { ...LCK, name: "Pub League", startGameweek: 1 });
  await asSam.mutation(page.joinLeague, { ...LCK, code: code.toLowerCase() });
  return { t, lck, craig, sam, asCraig, asSam, league, code };
}

describe("the Leagues page's list (spec/08, The Leagues page)", () => {
  test("your leagues, Overall, country and team first, then private ones, each with its size; the cap and the week", async () => {
    const { t, asSam, league, code } = await pub();
    await keepAllTables(t);
    expect(await asSam.query(page.myLeagues, LCK)).toEqual({
      leagues: [
        { id: expect.any(String), size: 2, kind: "overall" },
        { id: expect.any(String), size: 1, kind: "country", country: "South Korea" },
        { id: expect.any(String), size: 1, kind: "team", team: "GEN" },
        { id: league, size: 2, kind: "private", name: "Pub League", code, startGameweek: 1, maker: false },
      ],
      privates: { count: 1, cap: LCK_2027.settings.privateLeagueCap },
      gameweek: { number: 1, deadlinePassed: false },
      startChoices: expect.arrayContaining([{ gameweek: 1, deadline: expect.any(Number) }]),
    });
  });

  test("the maker is marked, and a new league counts from the next gameweek open or a later one", async () => {
    const { t, asCraig } = await pub();
    await passDeadlines(t, 3);
    const read = (await asCraig.query(page.myLeagues, LCK))!;
    expect(read.leagues.at(-1)).toMatchObject({ kind: "private", maker: true });
    expect(read.gameweek).toEqual({ number: 3, deadlinePassed: true });
    expect(read.startChoices.map((choice) => choice.gameweek)).toEqual([4]);
  });

  test("nobody signed in, or signed in with no team in the season: no list", async () => {
    const { t } = await world();
    expect(await t.query(page.myLeagues, LCK)).toBeNull();
    expect(await (await signedInAs(t, "account-nobody")).query(page.myLeagues, LCK)).toBeNull();
    expect(await (await signedInAs(t, "account-nobody")).query(page.myLeagues, { ...LCK, year: 1999 })).toBeNull();
  });
});

describe("private league actions from the page act for the signed-in account's own entry (spec/08, Private leagues)", () => {
  test("the maker renames, removes a manager and deletes; a member leaves", async () => {
    const { t, craig, sam, asCraig, asSam, league, code } = await pub();
    await asCraig.mutation(page.renameLeague, { ...LCK, league, name: "Bar League" });
    expect((await asSam.query(page.myLeagues, LCK))!.leagues.at(-1)).toMatchObject({ name: "Bar League" });

    await asSam.mutation(page.leaveLeague, { ...LCK, league });
    expect((await asSam.query(page.myLeagues, LCK))!.privates.count).toBe(0);
    await asSam.mutation(page.joinLeague, { ...LCK, code });
    await asCraig.mutation(page.removeFromLeague, { ...LCK, league, member: sam });
    expect((await asSam.query(page.myLeagues, LCK))!.leagues.map((l) => l.kind)).toEqual(["overall", "country", "team"]);

    await asCraig.mutation(page.deleteLeague, { ...LCK, league });
    expect((await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).map((l) => l.kind)).toEqual(["overall", "country", "team"]);
  });

  test("before the league has a table, its maker reads every other member to remove; anyone else reads none (#1055)", async () => {
    const { t, sam, asCraig, asSam, league } = await pub();
    expect(await everyOffTable(asCraig, { ...LCK, league })).toEqual([{ entry: sam, teamName: "Sam's Squad", country: "South Korea" }]);
    expect(await everyOffTable(asSam, { ...LCK, league })).toEqual([]);
    expect(await everyOffTable(t, { ...LCK, league })).toEqual([]);
  });

  test("before the league has a table anyone with its address reads who is in it and the team each supports; once it has one, its table says so (Craig, 1 Jan 2027)", async () => {
    const { t, craig, sam, asSam, league } = await pub();
    const members = async (reader: Pick<typeof t, "query">, at: string = league) => (await reader.query(page.leagueMembers, { ...LCK, league: at, paginationOpts: { numItems: 10, cursor: null } })).page;
    const both = [
      { entry: craig, teamName: "Faker Fan", country: "United Kingdom", supports: "T1", mine: false },
      { entry: sam, teamName: "Sam's Squad", country: "South Korea", supports: "GEN", mine: false },
    ];
    expect(await members(t)).toEqual(both);
    expect(await members(asSam)).toEqual([both[0], { ...both[1], mine: true }]);
    const overall = (await asSam.query(page.myLeagues, LCK))!.leagues[0]!.id;
    for (const other of [overall, "nobody"]) expect(await members(t, other)).toEqual([]);

    expect(await t.query(api.leagues.tablePage.leagueTablePage, { ...LCK, league, page: 1 })).toMatchObject({ week: null, startsAt: expect.any(Number) });
    for (const entry of [craig, sam]) await storeWeek(t, entry, 1, 10);
    await keepAllTables(t);
    expect(await members(asSam)).toEqual([]);
  });

  test("a link's league is named by its address, with how many are in it, never by its code, and only a private one (spec/08)", async () => {
    const { t, asSam, league, code } = await pub();
    const linked = (at: string, season: { competition: string; year: number } = LCK) => t.query(page.linkedLeague, { ...season, league: at });
    expect(await linked(league)).toEqual({ name: "Pub League", size: 2 });
    const overall = (await asSam.query(page.myLeagues, LCK))!.leagues[0]!.id;
    for (const other of [code, overall, "nobody"]) expect(await linked(other)).toBeNull();
    expect(await linked(league, { ...LCK, year: 1999 })).toBeNull();
  });

  test("a removed manager's code finds nothing, the same as a code no league has, so the ban isn't announced (Craig, 28 Nov 2026)", async () => {
    const { sam, asCraig, asSam, league, code } = await pub();
    await asCraig.mutation(page.removeFromLeague, { ...LCK, league, member: sam });
    expect(await asSam.mutation(page.joinLeague, { ...LCK, code })).toEqual({ wrong: { rule: "noCode", code } });
    expect(await asSam.mutation(page.joinLeague, { ...LCK, code: "NONE-0000" })).toEqual({ wrong: { rule: "noCode", code: "NONE-0000" } });
  });

  test("a code for a league you're in opens it: Join gives its id and changes nothing", async () => {
    const { asSam, league, code } = await pub();
    expect(await asSam.mutation(page.joinLeague, { ...LCK, code })).toEqual({ joined: league });
    expect((await asSam.query(page.myLeagues, LCK))!.privates.count).toBe(1);
  });

  test("the store's rules hold from the page: only the maker renames, the maker can't leave, the cap holds", async () => {
    const { t, lck, asCraig, asSam, league } = await pub();
    expect(await refusal(asSam.mutation(page.renameLeague, { ...LCK, league, name: "Mine" }))).toEqual({ rule: "notMaker" });
    expect(await refusal(asCraig.mutation(page.leaveLeague, { ...LCK, league }))).toEqual({ rule: "makerLeaves" });
    await setLeagueCaps(t, lck, 1, null);
    expect(await refusal(asCraig.mutation(page.createLeague, { ...LCK, name: "Two", startGameweek: 1 }))).toEqual({ rule: "privateLeagueCap", cap: 1 });
  });

  test("signed out, or with no team in the season, an action is refused and nothing changes", async () => {
    const { t, league, code } = await pub();
    const before = await t.run((ctx) => ctx.db.query("leagueEntries").collect());
    expect(await refusal(t.mutation(page.joinLeague, { ...LCK, code }))).toEqual({ rule: "signedOut" });
    const stranger = await signedInAs(t, "account-nobody");
    expect(await refusal(stranger.mutation(page.joinLeague, { ...LCK, code }))).toEqual({ rule: "noTeam" });
    expect(await refusal(stranger.mutation(page.deleteLeague, { ...LCK, league }))).toEqual({ rule: "noTeam" });
    expect(await t.run((ctx) => ctx.db.query("leagueEntries").collect())).toEqual(before);
  });

  test("every action counts one league write, and is refused at the limit (#617)", async () => {
    const { t, sam, asCraig, asSam, league, code } = await pub();
    const writes = () => t.run(async (ctx) => (await ctx.db.query("accountWrites").collect()).filter((row) => row.kind === "leagues").length);
    const before = await writes();
    await asCraig.mutation(page.renameLeague, { ...LCK, league, name: "Bar League" });
    expect(await writes()).toBe(before + 1);
    await setWriteLimit(t, "leagues", { count: 0, perHours: 1 });
    const actions = [
      asCraig.mutation(page.createLeague, { ...LCK, name: "Two", startGameweek: 1 }),
      asSam.mutation(page.joinLeague, { ...LCK, code }),
      asCraig.mutation(page.renameLeague, { ...LCK, league, name: "Again" }),
      asCraig.mutation(page.removeFromLeague, { ...LCK, league, member: sam }),
      asCraig.mutation(page.deleteLeague, { ...LCK, league }),
      asSam.mutation(page.leaveLeague, { ...LCK, league }),
    ];
    for (const action of actions) expect(await refusal(action)).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
  });

  test("a league made from the page has the signed-in entry as its maker", async () => {
    const { t, craig, league } = await pub();
    expect(await t.run((ctx) => ctx.db.get(league))).toMatchObject({ kind: "private", maker: craig });
  });
});
