import { describe, expect, test, vi } from "vitest";
import { WON_PER_M } from "../../shared/money";
import { api, internal } from "../_generated/api";
import { MS_PER_DAY } from "../../shared/time";
import { splitCountOf } from "../../shared/region";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { refusal } from "../refusal.setup";
import type { SaveRefusal } from "./store";
import { ACCOUNT, AGREED_VERSION, SQUAD, THREE_FROM_T1, inKnockouts, player, season, store, stored, world } from "./store.setup";
import { LCK, openToAll } from "../world/season.fixture";
import { storeTeam } from "../world/teams.fixture";

describe("Save team makes the entry (spec/09, Signing up)", () => {
  test("the squad becomes the account's entry, bought at today's prices, from the next deadline on 0 points", async () => {
    const { t, t1, save } = await world();
    const saved = await save();
    expect(saved).toMatchObject({ firstGameweek: 2, captain: "Faker" });
    const { managers, entries, picks } = await stored(t);
    expect(managers).toMatchObject([{ account: ACCOUNT, country: "United Kingdom", agreed: { version: AGREED_VERSION } }]);
    expect(entries).toMatchObject([{ teamName: "Baron Steal FC", favouriteTeam: t1, firstGameweek: 2, bank: 6 * WON_PER_M }]);
    expect(picks).toHaveLength(9);
    expect(picks.filter((p) => p.captain).map((p) => p.handle)).toEqual(["Faker"]);
    expect(picks[0]).toMatchObject({ handle: "Faker", captain: true }); // the Captain's row first, as storedWeek reads it
    expect(picks.find((p) => p.slot === "coach")).toMatchObject({ team: "KT", role: "coach", buyPrice: 5.5 * WON_PER_M });
    expect(picks.filter((p) => p.slot === "bench").map((p) => [p.benchOrder, p.handle])).toEqual([[1, "Clear"], [2, "Hype"]]);
  });

  test("the new manager is in Overall, their country's league and their team's (spec/08)", async () => {
    const { as, save } = await world();
    const { entry } = await save();
    expect((await as().query(internal.leagues.store.leaguesOf, { entry })).map((l) => l.kind)).toEqual(["overall", "country", "team"]);
  });

  test("a deadline that moved prices since the pick: refused at today's, saying by how much, and nothing stored", async () => {
    // Faker rose from 18.5m to 24.8m at gameweek 2: ₩100.3m, ₩0.3m over.
    const { t, save } = await world(season([{ team: "T1", role: "mid", handle: "Faker", won: 24_800_000 }]));
    expect(await refusal<SaveRefusal>(save())).toEqual({
      rule: "signUp",
      problems: [{ rule: "squad", problem: { rule: "overBudget", budget: 100 * WON_PER_M, cost: 100_300_000 } }],
    });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("a squad short of nine, a blank name or an unknown team is refused with each reason", async () => {
    const { save } = await world();
    const { problems } = (await refusal<SaveRefusal>(save({ squad: { ...SQUAD, bench: [SQUAD.bench[0]!] }, teamName: "  ", favouriteTeam: "lec" }))) as {
      problems: unknown[];
    };
    expect(problems).toEqual([
      { rule: "squad", problem: { rule: "slotCount", slot: "bench", expected: 2, actual: 1 } },
      { rule: "missing", field: "teamName" },
      { rule: "unknownTeam", teamId: "lec" },
    ]);
  });

  test("a pick with no price is refused, never bought free", async () => {
    const { save } = await world();
    const squad = { ...SQUAD, bench: [SQUAD.bench[0]!, player("Nobody", "BFX", "bot")] };
    expect(await refusal<SaveRefusal>(save({ squad }))).toEqual({ rule: "signUp", problems: [{ rule: "squad", problem: { rule: "unpriced", pickId: "Nobody" } }] });
  });

  test("a pick sent with another team or role than his roster's is refused, and nothing stored (spec/01-squad-and-slots.md:54)", async () => {
    const { t, save } = await world();
    const squad = { ...SQUAD, bench: [player("Clear", "T1", "top"), player("Hype", "KRX", "mid")] };
    expect(await refusal<SaveRefusal>(save({ squad }))).toEqual({
      rule: "signUp",
      problems: [
        { rule: "offRoster", pickId: "Clear" },
        { rule: "offRoster", pickId: "Hype" },
      ],
    });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("a joiner whose first gameweek is a knockout may hold three from one team, and one in a regular week may not (spec/10, Knockouts)", async () => {
    const { t, save } = await world(inKnockouts(season()));
    await save({ squad: THREE_FROM_T1 });
    expect((await stored(t)).picks.filter((p) => p.team === "T1")).toHaveLength(3);

    const regular = await world();
    expect(await refusal<SaveRefusal>(regular.save({ squad: THREE_FROM_T1 }))).toEqual({
      rule: "signUp",
      problems: [{ rule: "squad", problem: { rule: "overTeamCap", teamId: "T1", cap: 2, actual: 3 } }],
    });
  });

  test("a joiner whose first gameweek is a knockout spends its ₩110m, his bank against the season's ₩100m as on Transfers (spec/10, Knockouts)", async () => {
    // Faker at ₩30.5m from gameweek 2, the first to join: ₩106m, a bank of −₩6m.
    const dearer = (won: number) => inKnockouts(season([{ team: "T1", role: "mid", handle: "Faker", won }]));
    const knockout = await world(dearer(30_500_000));
    await knockout.save();
    expect((await stored(knockout.t)).entries).toMatchObject([{ bank: -6 * WON_PER_M }]);

    // At ₩35.5m: ₩111m, over the knockout's ₩110m.
    expect(await refusal<SaveRefusal>((await world(dearer(35_500_000))).save())).toEqual({
      rule: "signUp",
      problems: [{ rule: "squad", problem: { rule: "overBudget", budget: 110 * WON_PER_M, cost: 111 * WON_PER_M } }],
    });

    // A regular week stops at ₩100m.
    const regular = await world(season([{ team: "T1", role: "mid", handle: "Faker", won: 30_500_000 }]));
    expect(await refusal<SaveRefusal>(regular.save())).toEqual({
      rule: "signUp",
      problems: [{ rule: "squad", problem: { rule: "overBudget", budget: 100 * WON_PER_M, cost: 106 * WON_PER_M } }],
    });
  });

  test("after the last split's last deadline the season is over", async () => {
    const passed = season([], Date.now() - 30 * MS_PER_DAY);
    const { save } = await world({ ...passed, stages: [], gameweeks: passed.gameweeks.map((gameweek) => ({ ...gameweek, split: 3 })) });
    expect(await refusal<SaveRefusal>(save())).toEqual({ rule: "seasonOver" });
  });

  test("with only split 1's regular weeks stored and passed, Save team and the short sheet are refused as weeks to come (#1333)", async () => {
    const passed = { ...season([], Date.now() - 30 * MS_PER_DAY), stages: [] };
    const LEC = { competition: "LEC", year: LCK.year };
    expect([splitCountOf(LCK.competition, LCK.year), splitCountOf(LEC.competition, LEC.year)]).toEqual([3, 3]);
    expect(await refusal<SaveRefusal>((await world(passed)).save())).toEqual({ rule: "weeksToCome" });

    const { t, as, save } = await world();
    await save();
    await t.mutation(internal.world.season.loadSeason, { data: { ...passed, competition: { ...passed.competition, name: LEC.competition } } });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    const short = as().mutation(store.saveSecondTeam, { ...LEC, squad: SQUAD, teamName: "Caps Lock", favouriteTeam: g2 });
    expect(await refusal<SaveRefusal>(short)).toEqual({ rule: "weeksToCome" });
  });
});

describe("logging in (spec/09, Signing in again)", () => {
  test("an account with a team has it, and can't make a second", async () => {
    const { save, hasTeam } = await world();
    expect(await hasTeam()).toBe(false);
    await save();
    expect(await hasTeam()).toBe(true);
    expect(await refusal<SaveRefusal>(save({ teamName: "Second Go" }))).toEqual({ rule: "hasTeam" });
    expect(await hasTeam(LCK, "sam")).toBe(false);
  });

  test("the top bar's name and My profile's entry are the account's own team's, and null with no team or no season stored", async () => {
    const { as, save } = await world();
    expect(await as().query(store.myTeam, LCK)).toBeNull();
    const { entry } = await save({ teamName: "TSM" });
    expect(await as().query(store.myTeam, LCK)).toEqual({ entry, teamName: "TSM", raiseDue: false });
    expect(await as("sam").query(store.myTeam, LCK)).toBeNull();
    expect(await as().query(store.myTeam, { ...LCK, year: 1999 })).toBeNull();
  });

  test("a tab open since before myTeam still reads its team's name", async () => {
    const { as, save } = await world();
    expect(await as().query(store.myTeamName, LCK)).toBeNull();
    await save({ teamName: "TSM" });
    expect(await as().query(store.myTeamName, LCK)).toBe("TSM");
  });

  test("with no season stored, as after the sim's Wipe, an account has no team rather than an error on every page", async () => {
    const { hasTeam } = await world();
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await hasTeam({ ...LCK, year: 1999 })).toBe(false);
    expect(warned).toHaveBeenCalledWith("No LCK 1999 season is stored, so nobody has a team in it.");
    warned.mockRestore();
  });

  test("an account back for a new season keeps its one manager, with this sign-up's answers", async () => {
    const { t, save, hasTeam } = await world();
    // A manager from an earlier season, with no entry in this one.
    await t.run((ctx) => ctx.db.insert("managers", { account: ACCOUNT, country: "South Korea", agreed: { at: 0, version: "2026-01-01" } }));
    await save();
    const { managers, entries } = await stored(t);
    expect(managers).toMatchObject([{ account: ACCOUNT, country: "United Kingdom", agreed: { version: AGREED_VERSION } }]);
    expect(entries).toMatchObject([{ manager: managers[0]!._id }]);
    expect(await hasTeam()).toBe(true);
  });

  test("an account with only last year's team gives this year's answers too", async () => {
    const { t, save } = await world();
    await t.mutation(internal.world.season.loadSeason, { data: { ...season(), year: LCK.year - 1 } });
    await save({ year: LCK.year - 1, country: "South Korea" });
    await save();
    const { managers, entries } = await stored(t);
    expect(managers).toMatchObject([{ country: "United Kingdom" }]);
    expect(entries).toHaveLength(2);
  });
});

describe("the short sheet starts a second region (spec/16, One account, two regions)", () => {
  const LEC = { competition: "LEC", year: 2027 };
  /** An LCK manager, GB, and a made-up LEC season beside the LCK's, with G2 among its teams. */
  async function twoRegions() {
    const { t, t1, as, save, hasTeam } = await world();
    const data = season();
    await t.mutation(internal.world.season.loadSeason, { data: { ...data, competition: { ...data.competition, name: LEC.competition } } });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    const saveLec = (fields: Partial<{ teamName: string; favouriteTeam: string }> = {}) =>
      as().mutation(store.saveSecondTeam, { ...LEC, squad: SQUAD, teamName: "Caps Lock", favouriteTeam: g2, ...fields });
    return { t, t1, as, save, hasTeam, g2, saveLec };
  }

  test("a team name and a favourite team make the LEC entry; the account's country and Terms stay as they are", async () => {
    const { t, save, hasTeam, g2, saveLec } = await twoRegions();
    await save();
    const { entry } = await saveLec();
    const { managers, entries } = await stored(t);
    expect(managers).toMatchObject([{ account: ACCOUNT, country: "United Kingdom", agreed: { version: AGREED_VERSION } }]);
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({ _id: entry, manager: managers[0]!._id, teamName: "Caps Lock", favouriteTeam: g2, firstGameweek: 2 });
    expect(await hasTeam(LEC)).toBe(true);
  });

  test("My profile's entry is each region's own: the LEC's in the LEC, never the LCK's, and none before a team there", async () => {
    const { as, save, saveLec } = await twoRegions();
    const lck = await save();
    expect(await as().query(store.myTeam, LEC)).toBeNull();
    const lec = await saveLec();
    expect((await as().query(store.myTeam, LEC))?.entry).toBe(lec.entry);
    expect((await as().query(store.myTeam, LCK))?.entry).toBe(lck.entry);
  });

  test("the LEC team is in the LEC's Overall, the account's country's league and its favourite team's (spec/16)", async () => {
    const { t, as, save, g2, saveLec } = await twoRegions();
    await save();
    const { entry } = await saveLec();
    const { season } = (await t.run((ctx) => ctx.db.get(entry)))!;
    expect(await as().query(internal.leagues.store.leaguesOf, { entry })).toMatchObject([
      { kind: "overall", season },
      { kind: "country", season, country: "United Kingdom" },
      { kind: "team", season, team: g2 },
    ]);
  });

  test("signing up through Save team for a second region keeps the account's country, in both regions' leagues (spec/16: set once)", async () => {
    const { t, as, save, g2 } = await twoRegions();
    const lck = await save();
    const lec = await save({ competition: LEC.competition, teamName: "Caps Lock", favouriteTeam: g2, country: "France" });
    expect((await stored(t)).managers).toMatchObject([{ account: ACCOUNT, country: "United Kingdom" }]);
    for (const { entry } of [lck, lec]) {
      expect(await as().query(internal.leagues.store.leaguesOf, { entry })).toContainEqual(expect.objectContaining({ kind: "country", country: "United Kingdom" }));
    }
  });

  test("a favourite team is one of the region's own: an LCK team can't back an LEC entry", async () => {
    const { t1, save, saveLec } = await twoRegions();
    await save();
    expect(await refusal(saveLec({ favouriteTeam: t1 }))).toEqual({ rule: "signUp", problems: [{ rule: "unknownTeam", teamId: t1 }] });
  });

  test("LG-004: an LEC team can't back an LCK sign-up, and nothing is stored (spec/08-leagues.md:13)", async () => {
    const { t, save, g2 } = await twoRegions();
    expect(await refusal(save({ favouriteTeam: g2 }))).toEqual({ rule: "signUp", problems: [{ rule: "unknownTeam", teamId: g2 }] });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("Save team opens the short sheet only for an account with a team in another region this year, until it saves one here", async () => {
    const { t, as, save, saveLec } = await twoRegions();
    const plays = () => as().query(store.playsAnotherRegion, LEC);
    expect(await plays()).toBe(false);
    await t.mutation(internal.world.season.loadSeason, { data: { ...season(), year: LCK.year - 1 } });
    await save({ year: LCK.year - 1 });
    expect(await plays()).toBe(false);
    await save();
    expect(await plays()).toBe(true);
    await saveLec();
    expect(await plays()).toBe(false);
  });

  test("an account that has never signed up is refused, and nothing is stored", async () => {
    const { t, saveLec } = await twoRegions();
    expect(await refusal(saveLec())).toEqual({ rule: "noManager" });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("a second LEC team, or a blank name, is refused as Save team refuses it", async () => {
    const { save, saveLec } = await twoRegions();
    await save();
    expect(await refusal(saveLec({ teamName: " " }))).toEqual({ rule: "signUp", problems: [{ rule: "missing", field: "teamName" }] });
    await saveLec();
    expect(await refusal(saveLec({ teamName: "Again" }))).toEqual({ rule: "hasTeam" });
  });
});

describe("the account is the sign-in's, never the call's (SQ-809, spec/09-onboarding.md:23)", () => {
  test("Save team, the short sheet and hasTeam refuse another account's id sent as an argument", async () => {
    const { t, t1, save, as } = await world();
    await save({ account: "minji", teamName: "Minji FC" });
    const team = { ...LCK, squad: SQUAD, teamName: "Not Minji's", favouriteTeam: t1, account: "minji" };
    await expect(as().mutation(store.saveNewTeam, { ...team, country: "United Kingdom", agreedVersion: AGREED_VERSION } as never)).rejects.toThrow();
    await expect(as().mutation(store.saveSecondTeam, team as never)).rejects.toThrow();
    await expect(as().query(store.hasTeam, { ...LCK, account: "minji" } as never)).rejects.toThrow();
    expect((await stored(t)).entries.map((e) => e.teamName)).toEqual(["Minji FC"]);
  });

  test("signed out, each is refused as signedOut and nothing is stored", async () => {
    const { t, t1 } = await world();
    const team = { ...LCK, squad: SQUAD, teamName: "Nobody FC", favouriteTeam: t1 };
    expect(await refusal<SaveRefusal>(t.mutation(store.saveNewTeam, { ...team, country: "United Kingdom", agreedVersion: AGREED_VERSION }))).toEqual({ rule: "signedOut" });
    expect(await refusal<SaveRefusal>(t.mutation(store.saveSecondTeam, team))).toEqual({ rule: "signedOut" });
    expect(await refusal<SaveRefusal>(t.query(store.hasTeam, LCK))).toEqual({ rule: "signedOut" });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("an account deleted on another device can't save a team on a sign-in it still holds, open to all (#1269)", async () => {
    const { t, t1, save, as } = await world(openToAll(season()));
    const sam = await t.run((ctx) => ctx.db.insert("users", { email: "sam@gmail.com" }));
    await save({ account: sam, teamName: "Sam's Nine" });
    await as(sam).mutation(api.settings.page.deleteAccount, {});
    expect(await refusal<SaveRefusal>(save({ account: sam, teamName: "Sam's Nine II" }))).toEqual({ rule: "signedOut" });
    const team = { ...LCK, squad: SQUAD, teamName: "Sam's Nine II", favouriteTeam: t1 };
    expect(await refusal<SaveRefusal>(as(sam).mutation(store.saveSecondTeam, team))).toEqual({ rule: "signedOut" });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });
});
