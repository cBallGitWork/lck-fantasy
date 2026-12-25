import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { entryOf, kinds, make, newEntry, world } from "../leagues/store.setup";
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
    await expect(asAdmin(t).mutation(api.admin.teamNames.renameLeague, { league: overall, name: "Mine" })).rejects.toThrow("No private league");
  });
});
