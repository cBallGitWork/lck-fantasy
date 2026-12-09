import { refusal } from "../refusal.setup";
import { describe, expect, test } from "vitest";
import { setWriteLimit } from "../signIn/writeLimits.setup";
import { LCK_2027 } from "../world/season";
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
  test("made with a code, counting from this gameweek or a later one, its maker in it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await passDeadlines(t, 2);
    const { code } = await make(t, craig, "Gank Squad", 4);
    expect(code).toMatch(/^GANK-[A-Z2-9]{4}$/);
    const pub = (await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).at(-1);
    expect(pub).toMatchObject({ kind: "private", name: "Gank Squad", code, maker: craig, startGameweek: 4, size: 1 });
    await make(t, craig, "This Week", 2);
    expect(await refusal(make(t, craig, "  ", 2))).toEqual({ rule: "noName" });
  });

  test("the start week's choices are read on the server: this gameweek to the season's last (spec/08-leagues.md:52)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    await passDeadlines(t, 2);
    // data/lck's 2027 season holds gameweeks 1 to 4.
    expect(await refusal(make(t, craig, "Old League", 1))).toEqual({ rule: "startGameweek", choices: [2, 3, 4] });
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
    expect(await refusal((await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code: "NOPE-2222" }))).toEqual({
      rule: "noCode",
      code: "NOPE-2222",
    });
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

  // LG-067, LG-802: the cap is the season's data, checked on the server, not only by the box (#652).
  test("a name over the season's cap is refused on create and rename, counted as a reader counts it", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const max = LCK_2027.settings.leagueNameMaxLength;
    const tooLong = { rule: "nameTooLong", maxLength: max };
    expect(await refusal(make(t, craig, "a".repeat(max + 1)))).toEqual(tooLong);
    // Hangul typed as its letters (NFD) is one character per syllable, as the box counts it.
    const { league } = await make(t, craig, ` ${"롤".normalize("NFD").repeat(max)} `);
    const rename = (name: string) => as(t, craig).then((c) => c.mutation(store.renamePrivateLeague, { entry: craig, league, name }));
    expect(await refusal(rename("a".repeat(max + 1)))).toEqual(tooLong);
    await rename("a".repeat(max));
    expect(await kinds(t, craig)).toContain("a".repeat(max));
  });

  test("a manager the maker removes can't rejoin; one who left can", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    const jo = await entryOf(t, "Jo's Rift", "GB", t1);
    const { league, code } = await make(t, craig);
    for (const entry of [sam, jo]) await (await as(t, entry)).mutation(store.joinPrivateLeague, { entry, code });

    await (await as(t, craig)).mutation(store.removeFromPrivateLeague, { entry: craig, league, member: jo });
    expect(await refusal((await as(t, jo)).mutation(store.joinPrivateLeague, { entry: jo, code }))).toEqual({ rule: "removed" });
    expect(await kinds(t, jo)).toEqual(["overall", "country", "team"]);

    await (await as(t, sam)).mutation(store.leavePrivateLeague, { entry: sam, league });
    await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code });
    expect(await kinds(t, sam)).toContain("Pub League");

    await (await as(t, craig)).mutation(store.deletePrivateLeague, { entry: craig, league });
    expect(await t.run((ctx) => ctx.db.query("leagueRemovals").collect())).toEqual([]);
  });
});
