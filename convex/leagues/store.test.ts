import { refusal } from "../refusal.setup";
import { describe, expect, test } from "vitest";
import { setWriteLimit } from "../signIn/writeLimits.setup";
import { as, entryOf, kinds, make, newEntry, passDeadlines, passFirstDeadline, setLeagueCaps, store, world } from "./store.setup";

describe("leagues every manager joins", () => {
  test("a new manager is in Overall, their country's league and their team's, each made once", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team"]);
    expect((await (await as(t, sam)).query(store.leaguesOf, { entry: sam })).map((l) => l.size)).toEqual([2, 2, 2]);
  });

  test("a change of favourite team moves the manager to its league until the first gameweek's deadline", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await (await as(t, craig)).mutation(store.changeFavouriteTeam, { entry: craig, team: gen });
    const team = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l.kind === "team");
    expect(team).toMatchObject({ kind: "team", team: gen, size: 1 });

    // The lock is the entry's own first deadline, read on the server (spec/09-onboarding.md:29).
    await passFirstDeadline(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.changeFavouriteTeam, { entry: craig, team: t1 }))).toEqual({ rule: "favouriteTeamFixed" });
    expect((await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l.kind === "team")).toMatchObject({ team: gen });
  });

  test("a change of country moves the manager to its league until the first gameweek's deadline", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await (await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: " KR " });
    const country = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).filter((l) => l.kind === "country");
    expect(country).toMatchObject([{ country: "KR", size: 1 }]);
    expect(await refusal((await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: " " }))).toEqual({ rule: "noCountry" });

    await passFirstDeadline(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: "GB" }))).toEqual({ rule: "countryFixed" });
    expect(await t.run(async (ctx) => (await ctx.db.query("managers").first())?.country)).toBe("KR");
  });

  test("an entry never entered into its leagues is a broken row: the change says so and changes nothing", async () => {
    const { t, t1, gen } = await world();
    const entry = await newEntry(t, "Faker Fan", "GB", t1);
    await expect((await as(t, entry)).mutation(store.changeFavouriteTeam, { entry, team: gen })).rejects.toThrow(
      "isn't in its favourite team's league",
    );
    expect(await t.run(async (ctx) => (await ctx.db.get(entry))?.favouriteTeam)).toBe(t1);
  });

  test("a membership whose league is gone is said, not skipped", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const { league } = await make(t, craig);
    await t.run((ctx) => ctx.db.delete(league));
    await expect((await as(t, craig)).query(store.leaguesOf, { entry: craig })).rejects.toThrow(`No league ${league}`);
    await expect(make(t, craig, "Two")).rejects.toThrow(`No league ${league}`);
  });
});

describe("private leagues", () => {
  test("made with a code, counting from the next gameweek open or a later one, its maker in it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await passDeadlines(t, 2);
    const { code } = await make(t, craig, "Gank Squad", 4);
    expect(code).toMatch(/^GANK-[A-Z2-9]{4}$/);
    const pub = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).at(-1);
    expect(pub).toMatchObject({ kind: "private", name: "Gank Squad", code, maker: craig, startGameweek: 4, size: 1 });
    await make(t, craig, "Next Week", 3);
    expect(await refusal(make(t, craig, "  ", 3))).toEqual({ rule: "noName" });
  });

  test("the start week's choices are read on the server: the next gameweek open to the season's last, a locked one refused (spec/08-leagues.md:68-71; LG-075)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await passDeadlines(t, 2);
    // data/lck's 2027 season holds gameweeks 1 to 4.
    expect(await refusal(make(t, craig, "Locked Week", 2))).toEqual({ rule: "startGameweek", choices: [3, 4] });
    await passDeadlines(t, 4);
    expect(await refusal(make(t, craig, "Too Late", 4))).toEqual({ rule: "startGameweek", choices: [] });
  });

  test("another manager joins with the code in any case, once", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "KR", gen);
    const { league, code } = await make(t, craig);
    await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: ` ${code.toLowerCase()} ` });
    await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code });
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team", "Pub League"]);
    expect((await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l._id === league)?.size).toBe(2);
    expect(await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: "NOPE-2222" })).toEqual({
      wrong: { rule: "noCode", code: "NOPE-2222" },
    });
  });

  test("two private leagues can share a name, each with its own code (spec/08-leagues.md:62)", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "KR", gen);
    const [first, second] = [await make(t, craig), await make(t, sam)];
    expect(first.code).not.toBe(second.code);
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team", "Pub League"]);
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team", "Pub League"]);
  });

  test("after the season's wrong codes in an hour, 10 in data/lck, Join pauses, a right code too (spec/08-leagues.md:86)", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "KR", gen);
    const { code } = await make(t, craig);
    const join = async (tried: string) => (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: tried });
    for (let i = 0; i < 10; i++) expect(await join(`NOPE-${i}`)).toMatchObject({ wrong: { rule: "noCode" } });
    expect(await refusal(join(code))).toEqual({ rule: "joinPaused", retryAt: expect.any(Number) });
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team"]);
    // Wrong codes have their own limit: none of the 10 league writes is used.
    await make(t, sam, "Sam's League");
  });

  test("with the hour's league writes used, no code is looked up, right or wrong, so none can be guessed", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "KR", gen);
    const { code } = await make(t, craig);
    await setWriteLimit(t, "leagues", { count: 1, perHours: 1 });
    await make(t, sam, "Sam's League");
    for (const tried of [code, "NOPE-2222"]) {
      expect(await refusal((await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: tried }))).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
    }
  });

  test("a season with no wrong-code limit still counts each wrong code as a league write", async () => {
    const { t, t1, lck } = await world();
    const sam = await entryOf(t, "Sam's Squad", "KR", t1);
    await t.run(async (ctx) => {
      const { settings } = (await ctx.db.get(lck))!;
      await ctx.db.patch(lck, { settings: { ...settings, wrongCodeLimit: undefined } });
    });
    const join = async () => (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: "NOPE-2222" });
    for (let i = 0; i < 10; i++) await join();
    expect(await refusal(join())).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
  });

  test("with no size limit set, a join doesn't read the league's members", async () => {
    const { t, t1 } = await world({ transactionLimits: { documentsRead: 100 } });
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    const { league, code } = await make(t, craig);
    for (let i = 0; i < 100; i++) {
      const entry = await newEntry(t, `Member ${i}`, "GB", t1);
      await t.run((ctx) => ctx.db.insert("leagueEntries", { league, entry }));
    }
    expect(await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code })).toEqual({ joined: league });
  });

  test("up to the cap of private leagues, and a size cap when the data sets one (spec/08-leagues.md:61)", async () => {
    const { t, t1, lck } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    await setLeagueCaps(t, lck, 1, 1);
    const { code } = await make(t, craig);
    expect(await refusal(make(t, craig, "Two"))).toEqual({ rule: "privateLeagueCap", cap: 1 });
    expect(await refusal((await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code }))).toEqual({ rule: "leagueFull", size: 1 });
  });

  test("the cap is the season's data, never the call's: 25 in data/lck (spec/08-leagues.md:61)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    // 26 makes in a row would meet the league-writes limit first (#617), so it is raised here.
    await setWriteLimit(t, "leagues", { count: 30, perHours: 1 });
    for (let i = 1; i <= 25; i++) await make(t, craig, `League ${i}`);
    expect(await refusal(make(t, craig, "One Too Many"))).toEqual({ rule: "privateLeagueCap", cap: 25 });
  });

  test("the maker renames, removes a manager and deletes; a member leaves; the maker can't leave", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    const jo = await entryOf(t, "Jo's Rift", "GB", t1);
    const { league, code } = await make(t, craig);
    for (const entry of [sam, jo]) await (await as(t, entry)).mutation(store.joinPrivateLeague, { entry, code });

    expect(await refusal((await as(t, sam)).mutation(store.renamePrivateLeague, { entry: sam, league, name: "Mine" }))).toEqual({ rule: "notMaker" });
    await (await as(t, craig)).mutation(store.renamePrivateLeague, { entry: craig, league, name: "Office Rift" });
    expect(await kinds(t, sam)).toContain("Office Rift");

    await (await as(t, craig)).mutation(store.removeFromPrivateLeague, { entry: craig, league, member: jo });
    expect(await kinds(t, jo)).toEqual(["overall", "country", "team"]);

    await (await as(t, sam)).mutation(store.leavePrivateLeague, { entry: sam, league });
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team"]);
    expect(await refusal((await as(t, craig)).mutation(store.leavePrivateLeague, { entry: craig, league }))).toEqual({ rule: "makerLeaves" });

    await (await as(t, craig)).mutation(store.deletePrivateLeague, { entry: craig, league });
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team"]);
    expect(await t.run((ctx) => ctx.db.get(league))).toBeNull();
  });

  test("the maker can't remove himself: he deletes the league or stays in it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const { league } = await make(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.removeFromPrivateLeague, { entry: craig, league, member: craig }))).toEqual({ rule: "makerLeaves" });
    expect(await kinds(t, craig)).toContain("Pub League");
  });

  test("a rename to a blank name is refused, and the name stays", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const { league } = await make(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.renamePrivateLeague, { entry: craig, league, name: "  " }))).toEqual({ rule: "noName" });
    expect(await kinds(t, craig)).toContain("Pub League");
  });

  test("a rename counts towards the hour's league writes, as a make does (spec/09-onboarding.md:80)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await setWriteLimit(t, "leagues", { count: 2, perHours: 1 });
    const { league } = await make(t, craig);
    const rename = async (name: string) => (await as(t, craig)).mutation(store.renamePrivateLeague, { entry: craig, league, name });
    await rename("Office Rift");
    expect(await refusal(rename("Home Rift"))).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
    expect(await kinds(t, craig)).toContain("Office Rift");
  });

  test("a manager the maker removes can't rejoin; one who left can", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    const jo = await entryOf(t, "Jo's Rift", "GB", t1);
    const { league, code } = await make(t, craig);
    for (const entry of [sam, jo]) await (await as(t, entry)).mutation(store.joinPrivateLeague, { entry, code });

    await (await as(t, craig)).mutation(store.removeFromPrivateLeague, { entry: craig, league, member: jo });
    expect(await (await as(t, jo)).mutation(store.joinPrivateLeague, { entry: jo, code })).toEqual({ wrong: { rule: "removed" } });
    expect(await kinds(t, jo)).toEqual(["overall", "country", "team"]);

    await (await as(t, sam)).mutation(store.leavePrivateLeague, { entry: sam, league });
    await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code });
    expect(await kinds(t, sam)).toContain("Pub League");

    await (await as(t, craig)).mutation(store.deletePrivateLeague, { entry: craig, league });
    expect(await t.run((ctx) => ctx.db.query("leagueRemovals").collect())).toEqual([]);
  });
});
