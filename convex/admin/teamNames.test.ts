import { ConvexError } from "convex/values";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { newEntry, world } from "../leagues/store.setup";
import { ADMIN_PASSWORD_SETTING, type AdminRefusal } from "./access";
import { standInName } from "./teamNames";

const PASSWORD = "admin-password";

afterEach(() => vi.unstubAllEnvs());

describe("removing an offensive team name (spec/09; Craig, 30 Nov 2026)", () => {
  test("the stand-in is Team and five digits", () => {
    expect(standInName(() => 0)).toBe("Team 10000");
    expect(standInName(() => 0.38)).toBe("Team 44200");
    expect(standInName(() => 0.999999)).toBe("Team 99999");
  });

  test("an admin resets the name to a stand-in; the manager keeps the entry", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Something vile", "KR", t1);
    const name = await t.mutation(api.admin.teamNames.resetTeamName, { password: PASSWORD, entry });
    expect(name).toMatch(/^Team \d{5}$/);
    const row = await t.run((ctx) => ctx.db.get(entry));
    expect(row).toMatchObject({ teamName: name, favouriteTeam: t1 });
  });

  test("only an admin can reset it", async () => {
    vi.stubEnv(ADMIN_PASSWORD_SETTING, PASSWORD);
    const { t, t1 } = await world();
    const entry = await newEntry(t, "Faker's Chair", "KR", t1);
    const error = await t.mutation(api.admin.teamNames.resetTeamName, { password: "guess", entry }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConvexError);
    expect((error as ConvexError<AdminRefusal>).data).toEqual({ rule: "wrongPassword" });
    expect((await t.run((ctx) => ctx.db.get(entry)))?.teamName).toBe("Faker's Chair");
  });
});
