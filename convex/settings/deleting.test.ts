import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import { LEC_2027, as, entryOf, keepAllTables, kinds, make, onPage, passDeadlines, secondEntry, storeWeek, world, type T } from "../leagues/store.setup";
import { LCK_2027 } from "../world/season";
import { storeTeam } from "../world/teams.fixture";

const page = api.settings.page;
const SEASON = { competition: LCK_2027.competition.name, year: LCK_2027.year };

/** Craig with Week 1's 40 points, following Sam, and two leagues of his own: Pub League, which Haru joined before Sam
 *  (though Sam signed up first), and Solo, with nobody else in it. */
async function craigsWorld() {
  const { t, t1, gen } = await world();
  const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
  const sam = await entryOf(t, "Sam's Nine", "South Korea", gen);
  const haru = await entryOf(t, "Haru's Tower Divers", "South Korea", t1);
  const { league: pub, code } = await make(t, craig, "Pub League");
  await make(t, craig, "Solo");
  await (await onPage(t, haru)).join(code);
  await (await onPage(t, sam)).join(code);
  await t.run(async (ctx) => {
    const [mine, theirs] = await Promise.all([craig, sam].map(async (id) => (await ctx.db.get(id))!));
    await ctx.db.insert("entryGameweeks", { season: mine!.season, entry: craig, gameweek: 1, points: 40, hitPoints: 0, state: "live" });
    await ctx.db.insert("follows", { follower: mine!.manager, followed: theirs!.manager, accepted: true });
  });
  return { t, t1, craig, sam, haru, pub };
}

/** Jo's account, signed in with Google, as Convex Auth stores it, with no team. */
async function joByGoogle(ctx: MutationCtx): Promise<Id<"users">> {
  const userId = await ctx.db.insert("users", { email: "jo@gmail.com" });
  await ctx.db.insert("authAccounts", { userId, provider: "google", providerAccountId: "jo" });
  return userId;
}

const managerOf = (t: T, entry: Id<"entries">) => t.run(async (ctx) => (await ctx.db.get(entry))!.manager);

describe("the Delete sheet's rows (spec/12, Settings)", () => {
  test("are the manager's own weeks, points, leagues and follows, and who each league passes to", async () => {
    const { t, craig } = await craigsWorld();
    const { deleting } = (await (await as(t, craig)).query(page.mySettings, SEASON))!;
    expect(deleting).toMatchObject({
      weeks: { from: 1, to: 1, points: 40 },
      following: 1,
      followers: 0,
      made: [
        { name: "Pub League", heir: "Haru's Tower Divers", here: true },
        { name: "Solo", heir: null, here: true },
      ],
    });
    expect(deleting.leagues.map((league) => league.kind)).toEqual(["overall", "country", "team", "private", "private"]);
  });

  test("before any points, no weeks", async () => {
    const { t, t1 } = await world();
    const sam = await entryOf(t, "Sam's Nine", "South Korea", t1);
    expect((await (await as(t, sam)).query(page.mySettings, SEASON))!.deleting).toMatchObject({ weeks: null, following: 0, followers: 0, made: [] });
  });

  test("a late joiner's weeks start at its first gameweek, not the 0 stored before it (spec/09, joining mid-season)", async () => {
    const { t, t1 } = await world();
    const sam = await entryOf(t, "Sam's Nine", "South Korea", t1);
    const store = (gameweek: number, points: number) =>
      t.run(async (ctx) => {
        const { season } = (await ctx.db.get(sam))!;
        await ctx.db.insert("entryGameweeks", { season, entry: sam, gameweek, points, hitPoints: 0, state: "final" });
      });
    await t.run((ctx) => ctx.db.patch(sam, { firstGameweek: 2 }));
    await store(1, 0);
    const weeks = async () => (await (await as(t, sam)).query(page.mySettings, SEASON))!.deleting.weeks;
    expect(await weeks()).toBeNull();
    await store(2, 30);
    expect(await weeks()).toEqual({ from: 2, to: 2, points: 30 });
  });
});

describe("Delete account (spec/12, Settings)", () => {
  test("erases the team, its rows and the manager; Pub League passes to its earliest joiner and Solo goes", async () => {
    const { t, craig, sam, haru, pub } = await craigsWorld();
    await keepAllTables(t);
    const manager = await managerOf(t, craig);
    await (await as(t, craig)).mutation(page.deleteAccount, {});
    expect(await (await as(t, haru)).query(page.mySettings, SEASON)).not.toBeNull();
    const left = await t.run(async (ctx) => ({
      manager: await ctx.db.get(manager),
      entry: await ctx.db.get(craig),
      league: await ctx.db.get(pub),
      leagues: (await ctx.db.query("leagues").collect()).filter((league) => league.kind === "private").map((league) => league.name),
      rows: (await ctx.db.query("leagueRows").collect()).filter((row) => row.entry === craig),
      weeks: await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", craig)).collect(),
      follows: await ctx.db.query("follows").collect(),
    }));
    expect(left).toMatchObject({ manager: null, entry: null, league: { maker: haru }, leagues: ["Pub League"], rows: [], weeks: [], follows: [] });
    expect(await kinds(t, sam)).toContain("Pub League");
  });

  test("with a team in each region, takes both", async () => {
    const { t, craig } = await craigsWorld();
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2", "G2 Esports"));
    const craigLec = await secondEntry(t, craig, lec, "Caps Lock", g2);
    await (await as(t, craig)).mutation(page.deleteAccount, {});
    expect(await t.run((ctx) => ctx.db.get(craigLec))).toBeNull();
  });

  test("closes up the country and team tables, so the one below is told how far behind 1st he is, never 'clear' (#1149)", async () => {
    const { t, t1 } = await world();
    const four = [];
    for (const [name, points] of [["Haru's Tower Divers", 210], ["Faker Fan", 200], ["Sam's Nine", 190], ["Gank City", 178]] as const) {
      const entry = await entryOf(t, name, "South Korea", t1);
      await storeWeek(t, entry, 1, points);
      four.push(entry);
    }
    const [, craig, sam] = four;
    await keepAllTables(t);
    await (await as(t, craig!)).mutation(page.deleteAccount, {});
    await t.finishAllScheduledFunctions(() => {});
    const leagues = (await t.run((ctx) => ctx.db.query("leagues").collect())).filter((league) => league.kind === "country" || league.kind === "team");
    expect(leagues).toHaveLength(2);
    const asSam = await as(t, sam!);
    for (const league of leagues) {
      const read = (await asSam.query(api.leagues.tablePage.leagueTablePage, { ...SEASON, league: league._id }))!;
      expect(read.rows).toMatchObject([{ entry: sam, rank: 2, chase: { kind: "chasing", points: 20, rank: 1 } }]);
    }
  });

  test("for an account that never saved a team, erases its sign-in and limits (#1170)", async () => {
    const { t } = await craigsWorld();
    const user = await t.run(async (ctx) => {
      const userId = await joByGoogle(ctx);
      await ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 60_000 });
      await ctx.db.insert("wrongCodes", { account: userId, at: Date.now() });
      return userId;
    });
    const jo = signedInAs(t, user);
    expect(await jo.query(page.mySignIn, {})).toEqual({ email: "jo@gmail.com", provider: "google", elsewhere: null });
    await jo.mutation(page.deleteAccount, {});
    const left = await t.run(async (ctx) => ({
      user: await ctx.db.get(user),
      ways: await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", user)).collect(),
      sessions: await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", user)).collect(),
      codes: await ctx.db.query("wrongCodes").withIndex("by_account", (q) => q.eq("account", user)).collect(),
    }));
    expect(left).toEqual({ user: null, ways: [], sessions: [], codes: [] });
  });

  test("straight after, the same sign-in reads as no account, and every page's own reads as no team, never an error (#1269)", async () => {
    const { t } = await craigsWorld();
    const jo = signedInAs(t, await t.run(joByGoogle));
    await jo.mutation(page.deleteAccount, {});
    expect(await jo.query(page.mySignIn, {})).toBeNull();
    const store = api.signIn.store;
    expect(await jo.query(store.hasTeam, SEASON)).toBe(false);
    expect(await jo.query(store.myTeamName, SEASON)).toBeNull();
    expect(await jo.query(store.playsAnotherRegion, SEASON)).toBe(false);
    expect(await jo.query(api.gameweeks.homeFacts.homeFacts, SEASON)).toBeNull();
    expect(await jo.query(api.gameweeks.myPoints.myWeekPoints, SEASON)).toBeNull();
    expect(await jo.query(api.squads.weekStore.myWeek, SEASON)).toBeNull();
  });

  test("an account with a team names it and what its Delete sheet lists, for a region where it has none (#1243)", async () => {
    const { t, craig } = await craigsWorld();
    const { elsewhere } = (await (await as(t, craig)).query(page.mySignIn, {}))!;
    expect(elsewhere).toMatchObject({ teams: ["Faker Fan"], deleting: { weeks: { from: 1, to: 1, points: 40 }, following: 1, made: [{ name: "Pub League" }, { name: "Solo" }] } });
    expect(elsewhere!.deleting.leagues.map((league) => league.kind)).toEqual(["overall", "country", "team", "private", "private"]);
  });

  test("signed out, deletes nothing", async () => {
    const { t, craig } = await craigsWorld();
    expect(await refusal(t.mutation(page.deleteAccount, {}))).toEqual({ rule: "signedOut" });
    expect(await t.run((ctx) => ctx.db.get(craig))).not.toBeNull();
  });
});

describe("Delete team (spec/12: one region's team)", () => {
  test("erases this region's team alone: the other team, the account and its follows stay", async () => {
    const { t, craig, haru, pub } = await craigsWorld();
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2", "G2 Esports"));
    const craigLec = await secondEntry(t, craig, lec, "Caps Lock", g2);
    await (await as(t, craig)).mutation(page.deleteTeam, SEASON);
    const left = await t.run(async (ctx) => ({
      entry: await ctx.db.get(craig),
      other: await ctx.db.get(craigLec),
      manager: await ctx.db.get((await ctx.db.get(craigLec))!.manager),
      league: await ctx.db.get(pub),
      follows: (await ctx.db.query("follows").collect()).length,
    }));
    expect(left).toMatchObject({ entry: null, other: { teamName: "Caps Lock" }, manager: { country: "United Kingdom" }, league: { maker: haru }, follows: 1 });
  });

  test("is refused for a manager with no other team, who deletes the account instead", async () => {
    const { t, craig } = await craigsWorld();
    await expect((await as(t, craig)).mutation(page.deleteTeam, SEASON)).rejects.toThrow("no other team");
    expect(await t.run((ctx) => ctx.db.get(craig))).not.toBeNull();
  });
});
