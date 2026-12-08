import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { as, entryOf, kinds, make, store, world } from "../leagues/store.setup";
import { refusal } from "../refusal.setup";
import { LCK_2027 } from "../world/season";
import { ADMIN_PASSWORD_SETTING } from "./access";

const PASSWORD = "admin-password";

afterEach(() => vi.unstubAllEnvs());

// LG-068: an admin renames an offensive private league, as team names and banners are moderated (#652).
describe("renaming an offensive private league", () => {
  test("an admin renames it for every member, checked as the maker's name is; only an admin can", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    const { league, code } = await make(t, craig, "Something vile");
    await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code });
    const rename = (password: string, name: string) => t.mutation(api.admin.leagueNames.renameLeague, { password, league, name });

    expect(await refusal(rename("guess", "Pub League"))).toEqual({ rule: "wrongPassword" });
    const max = LCK_2027.settings.leagueNameMaxLength;
    expect(await refusal(rename(PASSWORD, "a".repeat(max + 1)))).toEqual({ rule: "nameTooLong", maxLength: max });
    expect(await kinds(t, sam)).toContain("Something vile");

    expect(await rename(PASSWORD, " Pub League ")).toBe("Pub League");
    for (const entry of [craig, sam]) expect(await kinds(t, entry)).toContain("Pub League");
  });

  test("an auto league has no name to change: said, not stored", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    const { t, t1 } = await world();
    await entryOf(t, "Faker Fan", "GB", t1);
    const overall = (await t.run((ctx) => ctx.db.query("leagues").first()))!._id;
    await expect(t.mutation(api.admin.leagueNames.renameLeague, { password: PASSWORD, league: overall, name: "Mine" })).rejects.toThrow("No private league");
  });
});
