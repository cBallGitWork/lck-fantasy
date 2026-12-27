import { LCK_2027 } from "../world/season";
import { refusal } from "../refusal.setup";
import { describe, expect, test } from "vitest";
import { setWriteLimit } from "../signIn/writeLimits.setup";
import { as, entryOf, keepAllTables, kinds, make, newEntry, onPage, passDeadlines, passFirstDeadline, patchSettings, setLeagueCaps, store, world } from "./store.setup";

describe("leagues every manager joins", () => {
  test("a new manager is in Overall, their country's league and their team's, each made once", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team"]);
    await keepAllTables(t);
    expect((await (await as(t, sam)).query(store.leaguesOf, { entry: sam })).map((l) => l.size)).toEqual([2, 2, 2]);
  });

  test("a change of favourite team moves the manager to its league until the first gameweek's deadline", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await (await as(t, craig)).mutation(store.changeFavouriteTeam, { entry: craig, team: gen });
    await keepAllTables(t);
    const team = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l.kind === "team");
    expect(team).toMatchObject({ kind: "team", team: gen, size: 1 });

    // The lock is the entry's own first deadline, read on the server (spec/09-onboarding.md:29).
    await passFirstDeadline(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.changeFavouriteTeam, { entry: craig, team: t1 }))).toEqual({ rule: "favouriteTeamFixed" });
    expect((await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l.kind === "team")).toMatchObject({ team: gen });
  });

  test("a change of country moves the manager to its league until the first gameweek's deadline", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await (await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: " South Korea " });
    await keepAllTables(t);
    const country = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).filter((l) => l.kind === "country");
    expect(country).toMatchObject([{ country: "South Korea", size: 1 }]);
    expect(await refusal((await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: " " }))).toEqual({ rule: "noCountry" });
    // spec/09-onboarding.md (Signing up): "Country is picked from a fixed list, so one country is one league".
    expect(await refusal((await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: "Korea" }))).toEqual({ rule: "unknownCountry", country: "Korea" });

    await passFirstDeadline(t, craig);
    expect(await refusal((await as(t, craig)).mutation(store.changeCountry, { entry: craig, country: "United Kingdom" }))).toEqual({ rule: "countryFixed" });
    expect(await t.run(async (ctx) => (await ctx.db.query("managers").first())?.country)).toBe("South Korea");
  });

  test.each(["overall", "country", "team"])("nobody leaves, renames or deletes the %s league, or removes a manager from it (spec/08-leagues.md:78)", async (kind) => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    const { _id: league } = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l.kind === kind)!;
    const rows = () => t.run(async (ctx) => ({ league: await ctx.db.get(league), members: await ctx.db.query("leagueEntries").collect() }));
    const before = await rows();
    const page = await onPage(t, craig);
    for (const call of [() => page.leave(league), () => page.rename(league, "Mine"), () => page.delete(league), () => page.remove(league, sam)]) {
      expect(await refusal(call)).toEqual({ rule: "notMember" });
    }
    expect(await rows()).toEqual(before);
  });

  test("an entry never entered into its leagues is a broken row: the change says so and changes nothing", async () => {
    const { t, t1, gen } = await world();
    const entry = await newEntry(t, "Faker Fan", "United Kingdom", t1);
    await expect((await as(t, entry)).mutation(store.changeFavouriteTeam, { entry, team: gen })).rejects.toThrow(
      "isn't in its favourite team's league",
    );
    expect(await t.run(async (ctx) => (await ctx.db.get(entry))?.favouriteTeam)).toBe(t1);
  });

  test("a membership whose league is gone is said, not skipped", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const { league } = await make(t, craig);
    await t.run((ctx) => ctx.db.delete(league));
    await expect((await as(t, craig)).query(store.leaguesOf, { entry: craig })).rejects.toThrow(`No league ${league}`);
    await expect(make(t, craig, "Two")).rejects.toThrow(`No league ${league}`);
  });
});

describe("private leagues", () => {
  test("made with a code, counting from the next gameweek open or a later one, its maker in it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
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
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await passDeadlines(t, 2);
    // data/lck's 2027 season holds gameweeks 1 to 4.
    expect(await refusal(make(t, craig, "Locked Week", 2))).toEqual({ rule: "startGameweek", choices: [3, 4] });
    await passDeadlines(t, 4);
    expect(await refusal(make(t, craig, "Too Late", 4))).toEqual({ rule: "startGameweek", choices: [] });
  });

  test("another manager joins with the code in any case, once", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
    const { league, code } = await make(t, craig);
    await (await onPage(t, sam)).join(` ${code.toLowerCase()} `);
    await (await onPage(t, sam)).join(code);
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team", "Pub League"]);
    expect((await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).find((l) => l._id === league)?.size).toBe(2);
    expect(await (await onPage(t, sam)).join("NOPE-2222")).toEqual({
      wrong: { rule: "noCode", code: "NOPE-2222" },
    });
  });

  test("two private leagues can share a name, each with its own code (spec/08-leagues.md:62)", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
    const [first, second] = [await make(t, craig), await make(t, sam)];
    expect(first.code).not.toBe(second.code);
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team", "Pub League"]);
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team", "Pub League"]);
  });

  test("after the season's wrong codes in an hour, 10 in data/lck, Join pauses, a right code too (spec/08-leagues.md:86)", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
    const { code } = await make(t, craig);
    const join = async (tried: string) => (await onPage(t, sam)).join(tried);
    for (let i = 0; i < 10; i++) expect(await join(`NOPE-${i}`)).toMatchObject({ wrong: { rule: "noCode" } });
    expect(await refusal(join(code))).toEqual({ rule: "joinPaused", retryAt: expect.any(Number) });
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team"]);
    // Wrong codes have their own limit: none of the 10 league writes is used.
    await make(t, sam, "Sam's League");
  });

  test("with the hour's league writes used, no code is looked up, right or wrong, so none can be guessed", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "South Korea", gen);
    const { code } = await make(t, craig);
    await setWriteLimit(t, "leagues", { count: 1, perHours: 1 });
    await make(t, sam, "Sam's League");
    for (const tried of [code, "NOPE-2222"]) {
      expect(await refusal((await onPage(t, sam)).join(tried))).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
    }
  });

  test("a season with no wrong-code limit still counts each wrong code as a league write", async () => {
    const { t, t1, lck } = await world();
    const sam = await entryOf(t, "Sam's Squad", "South Korea", t1);
    await patchSettings(t, lck, { wrongCodeLimit: undefined });
    const join = async () => (await onPage(t, sam)).join("NOPE-2222");
    for (let i = 0; i < 10; i++) await join();
    expect(await refusal(join())).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
  });

  test("with no size limit set, a join doesn't read the league's members", async () => {
    const { t, t1 } = await world({ transactionLimits: { documentsRead: 100 } });
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    const { league, code } = await make(t, craig);
    for (let i = 0; i < 100; i++) {
      const entry = await newEntry(t, `Member ${i}`, "United Kingdom", t1);
      await t.run((ctx) => ctx.db.insert("leagueEntries", { league, entry }));
    }
    expect(await (await onPage(t, sam)).join(code)).toEqual({ joined: league });
  });

  test("up to the cap of private leagues, and a size cap when the data sets one (spec/08-leagues.md:61)", async () => {
    const { t, t1, lck } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    await setLeagueCaps(t, lck, 1, 1);
    const { code } = await make(t, craig);
    expect(await refusal(make(t, craig, "Two"))).toEqual({ rule: "privateLeagueCap", cap: 1 });
    expect(await refusal((await onPage(t, sam)).join(code))).toEqual({ rule: "leagueFull", size: 1 });
  });

  test("the cap is the season's data, never the call's: 25 in data/lck (spec/08-leagues.md:61)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    // 26 makes in a row would meet the league-writes limit first (#617), so it is raised here.
    await setWriteLimit(t, "leagues", { count: 30, perHours: 1 });
    for (let i = 1; i <= 25; i++) await make(t, craig, `League ${i}`);
    expect(await refusal(make(t, craig, "One Too Many"))).toEqual({ rule: "privateLeagueCap", cap: 25 });
  });

  test("the maker renames, removes a manager and deletes; a member leaves; the maker can't leave", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    const jo = await entryOf(t, "Jo's Rift", "United Kingdom", t1);
    const { league, code } = await make(t, craig);
    for (const entry of [sam, jo]) await (await onPage(t, entry)).join(code);

    expect(await refusal((await onPage(t, sam)).rename(league, "Mine"))).toEqual({ rule: "notMaker" });
    await (await onPage(t, craig)).rename(league, "Office Rift");
    expect(await kinds(t, sam)).toContain("Office Rift");

    await (await onPage(t, craig)).remove(league, jo);
    expect(await kinds(t, jo)).toEqual(["overall", "country", "team"]);

    await (await onPage(t, sam)).leave(league);
    expect(await kinds(t, sam)).toEqual(["overall", "country", "team"]);
    expect(await refusal((await onPage(t, craig)).leave(league))).toEqual({ rule: "makerLeaves" });

    await (await onPage(t, craig)).delete(league);
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team"]);
    await keepAllTables(t);
    expect(await t.run((ctx) => ctx.db.get(league))).toBeNull();
  });

  test("the maker can't remove himself: he deletes the league or stays in it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const { league } = await make(t, craig);
    expect(await refusal((await onPage(t, craig)).remove(league, craig))).toEqual({ rule: "makerLeaves" });
    expect(await kinds(t, craig)).toContain("Pub League");
  });

  test("a rename to a blank name is refused, and the name stays", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const { league } = await make(t, craig);
    expect(await refusal((await onPage(t, craig)).rename(league, "  "))).toEqual({ rule: "noName" });
    expect(await kinds(t, craig)).toContain("Pub League");
  });

  // LG-067, LG-802: the limit is the season's data, checked on the server too (spec/08, Private leagues).
  test("a name over the season's limit is refused on create and rename, counted as a reader counts it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const max = LCK_2027.settings.leagueNameMax!;
    const tooLong = "a".repeat(max + 1);
    expect(await refusal(make(t, craig, tooLong))).toEqual({ rule: "nameTooLong", max });
    // Hangul typed as its letters is one character a syllable, as the box counts it.
    const { league } = await make(t, craig, ` ${"롤".normalize("NFD").repeat(max)} `);
    const rename = async (name: string) => (await onPage(t, craig)).rename(league, name);
    expect(await refusal(rename(tooLong))).toEqual({ rule: "nameTooLong", max });
    await rename("a".repeat(max));
    expect(await kinds(t, craig)).toContain("a".repeat(max));
  });

  test("a rename counts towards the hour's league writes, as a make does (spec/09-onboarding.md:80)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await setWriteLimit(t, "leagues", { count: 2, perHours: 1 });
    const { league } = await make(t, craig);
    const rename = async (name: string) => (await onPage(t, craig)).rename(league, name);
    await rename("Office Rift");
    expect(await refusal(rename("Home Rift"))).toMatchObject({ rule: "tooManyWrites", kind: "leagues" });
    expect(await kinds(t, craig)).toContain("Office Rift");
  });

  test("a manager the maker removes can't rejoin; one who left can", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
    const jo = await entryOf(t, "Jo's Rift", "United Kingdom", t1);
    const { league, code } = await make(t, craig);
    for (const entry of [sam, jo]) await (await onPage(t, entry)).join(code);

    await (await onPage(t, craig)).remove(league, jo);
    expect(await (await onPage(t, jo)).join(code)).toEqual({ wrong: { rule: "noCode", code } });
    expect(await kinds(t, jo)).toEqual(["overall", "country", "team"]);

    await (await onPage(t, sam)).leave(league);
    await (await onPage(t, sam)).join(code);
    expect(await kinds(t, sam)).toContain("Pub League");

    await (await onPage(t, craig)).delete(league);
    expect(await t.run((ctx) => ctx.db.query("leagueRemovals").collect())).toEqual([]);
  });
});
