import type { FunctionArgs } from "convex/server";
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { refusal } from "../refusal.setup";
import { as, entryOf, kinds, passFirstDeadline, store, world, type T } from "../leagues/store.setup";
import { setWriteLimit } from "../signIn/writeLimits.setup";
import { signedInAs } from "../test.setup";
import { LCK_2027 } from "../world/season";

const page = api.settings.page;
const SEASON = { competition: LCK_2027.competition.name, year: LCK_2027.year };

/** Everything Faker Fan has saved, as the page sends it back unchanged. */
const KEPT: Omit<FunctionArgs<typeof page.saveSettings>, "competition" | "year"> = {
  teamName: "Faker Fan",
  favouriteTeam: "T1",
  country: "United Kingdom",
  timeZone: null,
  deadlineReminder: false,
  weeklyRecap: false,
};

const save = async (t: T, entry: Id<"entries">, changes: Partial<typeof KEPT> = {}) =>
  (await as(t, entry)).mutation(page.saveSettings, { ...SEASON, ...KEPT, ...changes });

const settings = async (t: T, entry: Id<"entries">) => (await as(t, entry)).query(page.mySettings, SEASON);

describe("Settings' Save (spec/12, Settings)", () => {
  test("keeps the team name, zone and emails, and reads them back", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    expect(await settings(t, craig)).toMatchObject({ ...KEPT, favouriteTeamLocked: false, countryLocked: false, nameMax: LCK_2027.settings.teamNameMaxLength, otherTeams: [] });
    await save(t, craig, { teamName: "  Baron Steal Club ", timeZone: "Asia/Seoul", deadlineReminder: true });
    expect(await settings(t, craig)).toMatchObject({ teamName: "Baron Steal Club", timeZone: "Asia/Seoul", deadlineReminder: true, weeklyRecap: false });
    // Back to the browser's zone: none is kept.
    await save(t, craig);
    expect(await settings(t, craig)).toMatchObject({ timeZone: null });
  });

  test("the zone saved is the one every page reads, and none is the browser's", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const zone = async () => (await as(t, craig)).query(api.signIn.store.myTimeZone, {});
    expect(await zone()).toBeNull();
    await save(t, craig, { timeZone: "Asia/Seoul" });
    expect(await zone()).toBe("Asia/Seoul");
    await save(t, craig);
    expect(await zone()).toBeNull();
  });

  test("a favourite team and country changed move their leagues, and are refused once locked", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await save(t, craig, { favouriteTeam: "GEN", country: "South Korea" });
    expect(await settings(t, craig)).toMatchObject({ favouriteTeam: "GEN", country: "South Korea" });
    const leagues = await (await as(t, craig)).query(store.leaguesOf, { entry: craig });
    expect(leagues.filter((l) => l.kind === "country")).toMatchObject([{ country: "South Korea" }]);

    await passFirstDeadline(t, craig);
    expect(await settings(t, craig)).toMatchObject({ favouriteTeamLocked: true, countryLocked: true });
    // Unchanged, they save with the rest; changed, the Save is refused whole.
    await save(t, craig, { favouriteTeam: "GEN", country: "South Korea", teamName: "Late Rename" });
    expect(await refusal(save(t, craig, { favouriteTeam: "T1", country: "South Korea", teamName: "Not Kept" }))).toEqual({ rule: "favouriteTeamFixed" });
    expect(await refusal(save(t, craig, { favouriteTeam: "GEN", country: "Spain" }))).toEqual({ rule: "countryFixed" });
    expect(await settings(t, craig)).toMatchObject({ teamName: "Late Rename", favouriteTeam: "GEN", country: "South Korea" });
    expect(await kinds(t, craig)).toEqual(["overall", "country", "team"]);
  });

  test("a team name follows sign-up's rules and the season's cap (spec/09; spec/12)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const max = LCK_2027.settings.teamNameMaxLength;
    expect(await refusal(save(t, craig, { teamName: " ​ " }))).toEqual({ rule: "noName" });
    expect(await refusal(save(t, craig, { teamName: "x".repeat(max + 1) }))).toEqual({ rule: "nameTooLong", max });
    // A flag is one character, as the eye counts it.
    await save(t, craig, { teamName: `${"x".repeat(max - 1)}🇰🇷` });
    expect(await refusal(save(t, craig, { timeZone: "Mars/Olympus" }))).toEqual({ rule: "unknownZone", zone: "Mars/Olympus" });
    expect(await refusal(save(t, craig, { favouriteTeam: "G2" }))).toEqual({ rule: "unknownTeam", teamId: "G2" });
    expect(await settings(t, craig)).toMatchObject({ teamName: `${"x".repeat(max - 1)}🇰🇷`, timeZone: null, favouriteTeam: "T1" });
  });

  test("each Save counts towards the saves limit, refused with when to try again (#617)", async () => {
    const { t, t1 } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    await setWriteLimit(t, "saves", { count: 1, perHours: 1 });
    await save(t, craig, { teamName: "First" });
    expect(await refusal(save(t, craig, { teamName: "Second" }))).toMatchObject({ rule: "tooManyWrites", kind: "saves", retryAt: expect.any(Number) });
    expect(await settings(t, craig)).toMatchObject({ teamName: "First" });
  });

  test("nobody signed in, or signed in with no team, reads nothing and saves nothing", async () => {
    const { t } = await world();
    expect(await t.query(page.mySettings, SEASON)).toBeNull();
    expect(await refusal(t.mutation(page.saveSettings, { ...SEASON, ...KEPT }))).toEqual({ rule: "signedOut" });
    expect(await refusal(signedInAs(t, "nobody").mutation(page.saveSettings, { ...SEASON, ...KEPT }))).toEqual({ rule: "noTeam" });
  });
});
