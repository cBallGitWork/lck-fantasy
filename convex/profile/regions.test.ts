import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import lecSeason from "../../data/lec/season-2027.json";
import lecTeams from "../../data/lec/teams.json";
import { api, internal } from "../_generated/api";
import { add, LCK, world, YEAR } from "../admin/testManagerStore.setup";
import type { Id } from "../_generated/dataModel";
import type { SeasonFile } from "../world/season";
import { splitCountOf } from "../../shared/region";

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-23T12:00:00Z"), toFake: ["Date", "setTimeout"] }));
afterEach(() => vi.useRealTimers());

/** Two managers with a team in both regions; the second's LEC team is then deleted, so they play the LCK alone. */
async function two() {
  const t = await world();
  await t.run(async (ctx) => {
    for (const { name, oeId } of lecTeams.teams) await ctx.db.insert("teams", { name, oeId });
  });
  await t.mutation(internal.world.season.loadSeason, { data: lecSeason as SeasonFile });
  await add(t, 2, [LCK, "LEC"]);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const [both, lckOnly] = await t.run(async (ctx) => {
    const lck = (await ctx.db.query("competitions").collect()).find((one) => one.name === LCK)!;
    const lckSeason = (await ctx.db.query("seasons").collect()).find((one) => one.competition === lck._id)!;
    const entries = await ctx.db.query("entries").collect();
    return (await ctx.db.query("managers").collect()).map((manager) => {
      const own = entries.filter((entry) => entry.manager === manager._id);
      return { lck: own.find((entry) => entry.season === lckSeason._id)!, lec: own.find((entry) => entry.season !== lckSeason._id)! };
    });
  });
  await t.run((ctx) => ctx.db.delete(lckOnly!.lec._id));
  const regions = (manager: string, year = YEAR) => t.query(api.profile.regions.managerRegions, { year, manager });
  return { t, both: both!, lckOnly: lckOnly!, regions };
}

// spec/16, Profile and following: "Its top shows each region they play … A manager in one region shows only that one."
describe("the regions a manager plays", () => {
  test("from either region's team: each region with its team, favourite team and Overall", async () => {
    const { t, both, regions } = await two();
    const fromLec = await regions(both.lec._id);
    expect(fromLec).toEqual(await regions(both.lck._id));
    expect(fromLec!.map(({ competition, entry, team }) => ({ competition, entry, team }))).toEqual(
      expect.arrayContaining([
        { competition: LCK, entry: both.lck._id, team: both.lck.teamName },
        { competition: "LEC", entry: both.lec._id, team: both.lec.teamName },
      ]),
    );
    expect(fromLec).toHaveLength(2);
    const lecCodes = lecTeams.teams.map((team) => team.code);
    expect(lecCodes).toContain(fromLec!.find((one) => one.competition === "LEC")!.favouriteTeam);
    for (const { entry, overall } of fromLec!) {
      const kind = await t.run(async (ctx) => (overall ? (await ctx.db.get(overall))?.kind : null));
      expect([entry, kind]).toEqual([entry, "overall"]);
    }
  });

  test("one who plays one region shows only that one; another year shows none; an address naming nobody is null", async () => {
    const { lckOnly, regions } = await two();
    expect((await regions(lckOnly.lck._id))!.map(({ competition }) => competition)).toEqual([LCK]);
    expect(await regions(lckOnly.lck._id, YEAR - 1)).toEqual([]);
    expect(await regions(lckOnly.lec._id)).toBeNull();
    expect(await regions("nobody")).toBeNull();
  });
});

// spec/16: "the shown region's team, leagues and History sit below"; spec/08: History's Past seasons, "LCK 2027, Diamond II, 2,104th".
test("a two-region manager's Past seasons on each half list only that region's ended season", async () => {
  const { t, both } = await two();
  const finish = { lck: { rank: 2_104, tier: { tier: "diamond", division: 2 } }, lec: { rank: 18_330, tier: { tier: "gold", division: 1 } } } as const;
  await t.run(async (ctx) => {
    for (const region of ["lck", "lec"] as const) {
      const entry = both[region];
      const season = (await ctx.db.get(entry.season))!;
      const competition = (await ctx.db.get(season.competition))!;
      const last = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season._id)).collect()).at(-1)!;
      await ctx.db.patch(last._id, { state: "final", split: splitCountOf(competition.name, season.year) ?? season.splits.length });
      await ctx.db.insert("seasonFinishes", { season: season._id, entry: entry._id, manager: entry.manager, ...finish[region] });
    }
  });
  const past = async (competition: string, entry: Id<"entries">) => (await t.query(api.profile.page.managerProfile, { competition, year: YEAR, manager: entry }))!.pastSeasons;
  expect(await past(LCK, both.lck._id)).toEqual([{ season: `${LCK} ${YEAR}`, ...finish.lck }]);
  expect(await past("LEC", both.lec._id)).toEqual([{ season: `LEC ${YEAR}`, ...finish.lec }]);
});
