import { refusal } from "../refusal.setup";
import { describe, expect, test, vi } from "vitest";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { LEC_2027, as, entryOf, keepAllTables, kinds, make, onPage, passDeadlines, passFirstDeadline, secondEntry, setLeagueCaps, store, world, type T } from "./store.setup";
import { firstDeadlineOf } from "./store";
import { LCK_2027 } from "../world/season";
import { MS_PER_DAY } from "../../shared/time";
import { overallSplits } from "./tables";
import { storeTeam } from "../world/teams.fixture";

describe("one account, two regions (spec/16)", () => {
  /** The LCK world with the LEC's season and two of its teams beside it, and Craig in both. */
  async function twoRegions() {
    const { t, t1, lck } = await world();
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const [g2, fnc] = await t.run(async (ctx) => [
      await storeTeam(ctx, "G2", "G2 Esports"),
      await storeTeam(ctx, "FNC", "Fnatic"),
    ]);
    const craigLck = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const craigLec = await secondEntry(t, craigLck, lec, "Caps Lock", g2);
    return { t, lck, lec, t1, g2, fnc, craigLck, craigLec };
  }

  test("LG-009, LG-825: the favourite team changes only to one of the entry's own region's teams (spec/08-leagues.md:13)", async () => {
    const { t, t1, g2, craigLck, craigLec } = await twoRegions();
    expect(await refusal((await as(t, craigLck)).mutation(store.changeFavouriteTeam, { entry: craigLck, team: g2 }))).toEqual({ rule: "unknownTeam", teamId: g2 });
    expect(await refusal((await as(t, craigLec)).mutation(store.changeFavouriteTeam, { entry: craigLec, team: t1 }))).toEqual({ rule: "unknownTeam", teamId: t1 });
    expect((await entries(t, [craigLck, craigLec])).map((e) => e.favouriteTeam)).toEqual([t1, g2]);
    expect((await (await as(t, craigLck)).query(store.leaguesOf, { entry: craigLck })).find((l) => l.kind === "team")).toMatchObject({ team: t1 });
  });

  const entries = (t: T, ids: Id<"entries">[]) => t.run((ctx) => Promise.all(ids.map(async (id) => (await ctx.db.get(id))!)));

  test("one manager holds a team in each region, each with its own name", async () => {
    const { t, lck, lec, craigLck, craigLec } = await twoRegions();
    const [a, b] = await entries(t, [craigLck, craigLec]);
    expect(a!.manager).toBe(b!.manager);
    expect([a!.season, a!.teamName, b!.season, b!.teamName]).toEqual([lck, "Faker Fan", lec, "Caps Lock"]);
  });

  test("the favourite team is each region's entry's; the country is the account's, in both", async () => {
    const { t, t1, fnc, craigLck, craigLec } = await twoRegions();
    await (await as(t, craigLec)).mutation(store.changeFavouriteTeam, { entry: craigLec, team: fnc });
    expect((await entries(t, [craigLck, craigLec])).map((e) => e.favouriteTeam)).toEqual([t1, fnc]);
    for (const entry of [craigLck, craigLec]) {
      expect((await (await as(t, entry)).query(store.leaguesOf, { entry })).filter((l) => l.kind === "country")).toMatchObject([{ country: "United Kingdom" }]);
    }
  });

  test("a change of country moves both regions' country leagues, and locks at either entry's first deadline", async () => {
    const { t, craigLck, craigLec } = await twoRegions();
    await (await as(t, craigLec)).mutation(store.changeCountry, { entry: craigLec, country: "Germany" });
    await keepAllTables(t);
    for (const entry of [craigLck, craigLec]) {
      expect((await (await as(t, entry)).query(store.leaguesOf, { entry })).filter((l) => l.kind === "country")).toMatchObject([{ country: "Germany", size: 1 }]);
    }
    await passFirstDeadline(t, craigLck);
    expect(await refusal((await as(t, craigLec)).mutation(store.changeCountry, { entry: craigLec, country: "United Kingdom" }))).toEqual({ rule: "countryFixed" });
  });

  test("Settings dates each lock: the favourite team's at its own team's first deadline, the country's at the earlier of the two", async () => {
    const { t, craigLck, craigLec } = await twoRegions();
    const deadlineOf = (entry: Id<"entries">) => t.run(async (ctx) => firstDeadlineOf(ctx, (await ctx.db.get(entry))!));
    // The LEC's first week starts a day after the LCK's.
    await t.run(async (ctx) => {
      const { season, firstGameweek } = (await ctx.db.get(craigLec))!;
      const week = (await ctx.db.query("gameweeks").collect()).find((row) => row.season === season && row.number === firstGameweek)!;
      await ctx.db.patch(week._id, { deadline: week.deadline + MS_PER_DAY });
    });
    const [lck, lec] = [await deadlineOf(craigLck), await deadlineOf(craigLec)];
    expect(lec - lck).toBe(MS_PER_DAY);
    const pageOf = async (entry: Id<"entries">, { competition, year }: typeof LCK_2027 | typeof LEC_2027) => (await as(t, entry)).query(api.settings.page.mySettings, { competition: competition.name, year });
    expect(await pageOf(craigLck, LCK_2027)).toMatchObject({ favouriteTeamLocks: lck, countryLocks: Math.min(lck, lec) });
    expect(await pageOf(craigLec, LEC_2027)).toMatchObject({ favouriteTeamLocks: lec, countryLocks: Math.min(lck, lec) });
  });

  test("an LCK and an LEC entry land in two separate Overall, country and team leagues", async () => {
    const { t, lck, lec, craigLck, craigLec } = await twoRegions();
    await keepAllTables(t);
    const shape = async (entry: Id<"entries">) => (await (await as(t, entry)).query(store.leaguesOf, { entry })).map((l) => [l.kind, l.season, l.size]);
    expect(await shape(craigLck)).toEqual([["overall", lck, 1], ["country", lck, 1], ["team", lck, 1]]);
    expect(await shape(craigLec)).toEqual([["overall", lec, 1], ["country", lec, 1], ["team", lec, 1]]);
  });

  test("a private league belongs to its region: its code joins no other region's team, and says whose it is (spec/08-leagues.md:88)", async () => {
    const { t, lck, craigLck, craigLec } = await twoRegions();
    const { league, code } = await make(t, craigLck);
    expect((await t.run((ctx) => ctx.db.get(league)))?.season).toBe(lck);
    expect(await (await onPage(t, craigLec)).join(code)).toEqual({
      wrong: { rule: "otherRegion", competition: "LCK" },
    });
    expect(await kinds(t, craigLec)).toEqual(["overall", "country", "team"]);
  });

  test("the cap of private leagues counts per region", async () => {
    const { t, lck, lec, craigLck, craigLec } = await twoRegions();
    for (const season of [lck, lec]) await setLeagueCaps(t, season, 1, null);
    await make(t, craigLck, "Pub League");
    await make(t, craigLec, "Kneipe");
    expect(await refusal(make(t, craigLec, "Two"))).toEqual({ rule: "privateLeagueCap", cap: 1 });
  });

  test("each season holds its splits, whether Overall splits and its money sign, as data", async () => {
    const { t } = await twoRegions();
    const seasonOf = (competition: string) => t.query(internal.world.season.seasonOf, { competition, year: 2027 });
    const [lck, lec] = [(await seasonOf("LCK"))!, (await seasonOf("LEC"))!];
    expect(lec.splits.map((s) => s.name)).toEqual(["Spring", "Summer"]);
    expect([overallSplits(lec.settings), lec.competition.currency]).toEqual([false, "€"]);
    expect([overallSplits(lck.settings), lck.competition.currency]).toEqual([true, "₩"]);
  });

  test("each player's nationality is data, for his flag", async () => {
    const { t } = await twoRegions();
    const caps = await t.run((ctx) => ctx.db.insert("players", { handle: "Caps", oeId: "oe-caps", nationality: "DK" }));
    expect((await t.run((ctx) => ctx.db.get(caps)))?.nationality).toBe("DK");
  });
});
