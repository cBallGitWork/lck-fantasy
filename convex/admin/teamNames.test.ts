import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { entryOf, kinds, LEC_2027, make, newEntry, world } from "../leagues/store.setup";
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { asAdmin } from "./access.setup";
import { standInName } from "./teamNames";

afterEach(() => vi.unstubAllEnvs());

describe("removing an offensive team name (spec/09; Craig, 30 Nov 2026)", () => {
  test("the stand-in is Team and five digits", () => {
    expect(standInName(() => 0)).toBe("Team 10000");
    expect(standInName(() => 0.38)).toBe("Team 44200");
    expect(standInName(() => 0.999999)).toBe("Team 99999");
  });

  test("an admin resets the name to a stand-in; the manager keeps the entry", async () => {
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Something vile", "South Korea", t1);
    const name = await asAdmin(t).mutation(api.admin.teamNames.resetTeamName, { entry });
    expect(name).toMatch(/^Team \d{5}$/);
    const row = await t.run((ctx) => ctx.db.get(entry));
    expect(row).toMatchObject({ teamName: name, favouriteTeam: t1 });
  });

  test("only an admin can reset it", async () => {
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Faker's Chair", "South Korea", t1);
    asAdmin(t);
    expect(await refusal(signedInAs(t, "manager").mutation(api.admin.teamNames.resetTeamName, { entry }))).toEqual({ rule: "notAdmin", account: "manager" });
    expect((await t.run((ctx) => ctx.db.get(entry)))?.teamName).toBe("Faker's Chair");
  });
});

// spec/12-pages.md:373 and spec/13-korean-touches.md:59: the banner is "moderated like team names".
describe("removing an offensive hangul banner (AC-148, AC-811)", () => {
  test("an admin clears the banner; the team name and entry stay, and only an admin can", async () => {
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Baron Steal FC", "South Korea", t1);
    await t.run((ctx) => ctx.db.patch(entry, { banner: "나쁜 말" }));
    asAdmin(t);
    expect(await refusal(signedInAs(t, "manager").mutation(api.admin.teamNames.clearBanner, { entry }))).toEqual({ rule: "notAdmin", account: "manager" });
    expect((await t.run((ctx) => ctx.db.get(entry)))?.banner).toBe("나쁜 말");
    await asAdmin(t).mutation(api.admin.teamNames.clearBanner, { entry });
    const row = await t.run((ctx) => ctx.db.get(entry));
    expect(row).toMatchObject({ teamName: "Baron Steal FC", favouriteTeam: t1 });
    expect(row?.banner).toBeUndefined();
  });
});

// spec/08, Private leagues (LG-068): "An admin can rename an offensive league".
describe("renaming an offensive private league", () => {
  test("every member sees the new name, checked as the maker's is; only an admin can", async () => {
    const { t, t1 } = await world();
    const maker = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const { league } = await make(t, maker, "Something vile");
    const rename = (name: string) => asAdmin(t).mutation(api.admin.teamNames.renameLeague, { league, name });
    asAdmin(t);
    expect(await refusal(signedInAs(t, "manager").mutation(api.admin.teamNames.renameLeague, { league, name: "Pub League" }))).toEqual({ rule: "notAdmin", account: "manager" });
    const max = LCK_2027.settings.leagueNameMax!;
    expect(await refusal(rename("a".repeat(max + 1)))).toEqual({ rule: "nameTooLong", max });
    expect(await kinds(t, maker)).toContain("Something vile");
    expect(await rename(" Pub League ")).toBe("Pub League");
    expect(await kinds(t, maker)).toContain("Pub League");
  });

  test("a league every manager joins has no name to change", async () => {
    const { t, t1 } = await world();
    await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const overall = (await t.run((ctx) => ctx.db.query("leagues").first()))!._id;
    expect(await refusal(asAdmin(t).mutation(api.admin.teamNames.renameLeague, { league: overall, name: "Mine" }))).toEqual({ rule: "leagueGone" });
  });
});

describe("finding a name to change (#1015; AC-898, AC-899)", () => {
  const LCK = { competition: "LCK" };

  test("two teams of one name are told apart by country, favourite team and when they joined; the one picked is reset", async () => {
    const { t, t1, gen } = await world();
    const one = await newEntry(t, "Faker's Chair", "South Korea", t1);
    const two = await t.run(async (ctx) => {
      const manager = await ctx.db.insert("managers", { account: "two", country: "France", agreed: { at: 0, version: "test" } });
      const { season, teamName, firstGameweek, bank } = (await ctx.db.get(one))!;
      return ctx.db.insert("entries", { season, teamName, firstGameweek, bank, manager, favouriteTeam: gen });
    });
    await newEntry(t, "Baron Steal FC", "France", gen);
    const admin = asAdmin(t);
    const found = await admin.query(api.admin.teamNames.findTeams, { ...LCK, name: "faker" });
    const joinedAt: unknown = expect.any(Number);
    expect(found.more).toBe(false);
    expect(found.found).toEqual([
      { entry: one, teamName: "Faker's Chair", country: "South Korea", favouriteTeam: "T1", joinedAt },
      { entry: two, teamName: "Faker's Chair", country: "France", favouriteTeam: "GEN", joinedAt },
    ]);
    await admin.mutation(api.admin.teamNames.resetTeamName, { entry: two });
    expect((await admin.query(api.admin.teamNames.findTeams, { ...LCK, name: "Faker" })).found.map((team) => team.entry)).toEqual([one]);
  });

  test("a search finds 20 teams at most and says there are more, and none of another region's", async () => {
    const { t, t1 } = await world();
    for (let i = 0; i < 20; i++) await newEntry(t, `Vile ${i}`, "France", t1);
    const lec = await t.mutation(internal.world.season.loadSeason, { data: { ...LEC_2027, prices: [] } });
    await newEntry(t, "Rude in the LEC", "France", t1, lec);
    const find = (name: string) => asAdmin(t).query(api.admin.teamNames.findTeams, { ...LCK, name });
    expect(await find("vile")).toMatchObject({ found: { length: 20 }, more: false });
    await newEntry(t, "Vile 20", "France", t1);
    expect(await find("vile")).toMatchObject({ found: { length: 20 }, more: true });
    expect(await find("rude")).toEqual({ found: [], more: false });
  });

  test("a private league is found with its code and its maker's team", async () => {
    const { t, t1 } = await world();
    const maker = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const { league, code } = await make(t, maker, "Something vile");
    await make(t, maker, "Pub League");
    expect(await asAdmin(t).query(api.admin.teamNames.findLeagues, { ...LCK, name: "vile" })).toEqual({ found: [{ league, name: "Something vile", code, maker: "Faker Fan" }], more: false });
  });

  test("only an admin searches; a team gone since the search is refused in its own rule", async () => {
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Something vile", "France", t1);
    asAdmin(t);
    const manager = signedInAs(t, "manager");
    expect(await refusal(manager.query(api.admin.teamNames.findTeams, { ...LCK, name: "vile" }))).toMatchObject({ rule: "notAdmin" });
    expect(await refusal(manager.query(api.admin.teamNames.findLeagues, { ...LCK, name: "vile" }))).toMatchObject({ rule: "notAdmin" });
    await t.run((ctx) => ctx.db.delete(entry));
    expect(await refusal(asAdmin(t).mutation(api.admin.teamNames.resetTeamName, { entry }))).toEqual({ rule: "teamGone" });
  });
});
