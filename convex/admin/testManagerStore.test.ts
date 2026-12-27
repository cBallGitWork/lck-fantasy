import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import lckTeams from "../../data/lck/teams.json";
import lecTeams from "../../data/lec/teams.json";
import testManagerData from "../../data/testManagers.json";
import { internal } from "../_generated/api";
import { budgetProblems } from "../squads/budget";
import { squadProblems, type Squad } from "../squads/squad";
import { LEC_2027 } from "../leagues/store.setup";
import { LCK_2027, LEC_2027 as LEC_SEASON, pickOfPrice, pricesFor } from "../world/season";
import { inKnockouts } from "../signIn/store.setup";
import { add, LCK, world, YEAR, type World } from "./testManagerStore.setup";

/** How many of his favourite team's picks each loyal test manager's squad holds. */
const picksOfOwnTeam = (t: World) =>
  t.run(async (ctx) => {
    const managers = (await ctx.db.query("managers").collect()).filter((m) => m.testStyle === "loyal");
    return Promise.all(managers.map(async (manager) => {
      const entry = (await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).unique())!;
      const team = (await ctx.db.get(entry.favouriteTeam))!;
      const code = lckTeams.teams.find((known) => known.oeId === team.oeId)!.code;
      const picks = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
      return picks.filter((pick) => pick.team === code).length;
    }));
  });

describe("test managers sign up as managers do (#400)", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout"] }));
  afterEach(() => vi.useRealTimers());

  test("`only` signs up one region's half of a run while the other's season isn't stored (spec/10, The road to launch)", async () => {
    const t = await world();
    const groups = [{ competitions: [LCK, "LEC"], managers: 2 }, { competitions: ["LEC"], managers: 1 }, { competitions: [LCK], managers: 1 }];
    const run = (only?: string) => t.mutation(internal.admin.testManagerStore.addTestManagers, { year: LCK_2027.year, groups, only });
    await expect(run()).rejects.toThrow("No LEC 2027 season is stored.");
    expect(await run(LCK)).toEqual({ added: 3, upTo: 3, of: 3 });
    await expect(run("Lck")).rejects.toThrow("None of the run's test managers play the Lck.");
  });

  test("a run past one batch signs up every one, each with a legal squad, his name and his three leagues", async () => {
    const t = await world();
    expect(await add(t, 30)).toEqual({ added: 10, upTo: 10, of: 30 });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const stored = await t.run(async (ctx) => {
      const managers = await ctx.db.query("managers").collect();
      const entries = await ctx.db.query("entries").collect();
      const squads = await Promise.all(entries.map(async (entry) => {
        const picks = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
        const squad: Squad = {
          starters: picks.filter((p) => p.slot !== "bench").map((p) => ({ slot: p.slot as Squad["starters"][number]["slot"], pick: pickOfPrice(p) })),
          bench: picks.filter((p) => p.slot === "bench").sort((a, b) => a.benchOrder! - b.benchOrder!).map(pickOfPrice),
        };
        const memberships = await ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
        const leagues = await Promise.all(memberships.map(async (row) => (await ctx.db.get(row.league))!));
        // Private leagues are testManagerLeagueStore.test.ts's.
        return { squad, leagues: leagues.filter((league) => league.kind !== "private").length, captains: picks.filter((p) => p.captain).length };
      }));
      return { managers, entries, squads };
    });

    expect(stored.managers).toHaveLength(30);
    expect(new Set(stored.managers.map((m) => m.testStyle)).size).toBe(4);
    for (const manager of stored.managers) expect(manager.name).toMatch(/^\S+ [A-Z]\.$/);
    expect(stored.entries).toHaveLength(30);
    const prices = pricesFor(LCK_2027.prices.flatMap((week) => week.picks.map((pick) => ({ ...pick, fromGameweek: week.fromGameweek }))), 1);
    for (const { squad, leagues, captains } of stored.squads) {
      expect(squadProblems(squad, LCK_2027.settings.squad)).toEqual([]);
      expect(budgetProblems(squad, prices, LCK_2027.settings.budget)).toEqual([]);
      expect(leagues).toBe(3);
      expect(captains).toBe(1);
    }
    // Three seconds alone on 2027's real rosters; the full suite in parallel slows it past the default.
  }, 60_000);

  test("a loyal fan's favourite team is the one he is loyal to: his squad holds its players", async () => {
    const t = await world();
    await add(t, 8);
    expect(await picksOfOwnTeam(t)).toEqual([LCK_2027.settings.squad.teamCap, LCK_2027.settings.squad.teamCap]);
  });

  test("signed up for a knockout week, a loyal fan holds the three the knockouts allow (spec/10, Knockouts)", async () => {
    const t = await world();
    await t.mutation(internal.world.season.loadSeason, { data: inKnockouts(LCK_2027) });
    await add(t, 8);
    expect(await picksOfOwnTeam(t)).toEqual([3, 3]);
  });

  test("run again, a test manager with a team keeps it", async () => {
    const t = await world();
    await add(t, 5);
    expect(await add(t, 7)).toEqual({ added: 2, upTo: 7, of: 7 });
    expect(await t.run((ctx) => ctx.db.query("entries").collect())).toHaveLength(7);
  });

  test("the LEC's are European: one who plays both is one person, with each region's own favourite team (#897)", async () => {
    const t = await world();
    await t.run(async (ctx) => {
      for (const team of lecTeams.teams) await ctx.db.insert("teams", { name: team.name, oeId: team.oeId });
    });
    await t.mutation(internal.world.season.loadSeason, { data: LEC_SEASON });
    const LEC = LEC_SEASON.competition.name;
    // January's groups, as data/testManagers.json lists them: the LEC first (#1018).
    const groups = [{ competitions: [LEC, LCK], managers: 4 }, { competitions: [LEC], managers: 4 }];
    const managers = async () =>
      t.run(async (ctx) =>
        Promise.all((await ctx.db.query("managers").collect()).map(async (manager) => {
          const entries = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).collect();
          const favourites = await Promise.all(entries.map(async (entry) => (await ctx.db.get(entry.favouriteTeam))!.oeId));
          return { account: manager.account, name: manager.name, country: manager.country, teamNames: entries.map((entry) => entry.teamName), favourites };
        })),
      );
    const lck = new Set(lckTeams.teams.map((team) => team.oeId));
    const lec = new Set(lecTeams.teams.map((team) => team.oeId));
    const { countries, names } = testManagerData.regions.LEC;
    const given = names.people.flatMap((people) => people.given);

    // Loaded for the LEC alone, as January's test is: every one is one of its European fans.
    await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: YEAR, groups, only: LEC });
    const lecAlone = await managers();
    expect(lecAlone).toHaveLength(8);
    for (const { name, country, teamNames, favourites } of lecAlone) {
      expect(Object.keys(countries)).toContain(country);
      expect(given).toContain(name!.split(" ")[0]);
      expect(names.teamFirst.some((first) => teamNames[0]!.startsWith(`${first} `))).toBe(true);
      expect(lec.has(favourites[0]!)).toBe(true);
    }

    // The LCK loaded after: one who plays both keeps his name and country, with an LCK favourite there.
    await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: YEAR, groups, only: LCK });
    const after = await managers();
    const both = after.filter((m) => m.favourites.length === 2);
    expect(both).toHaveLength(4);
    for (const one of both) {
      const before = lecAlone.find((m) => m.account === one.account)!;
      expect([one.name, one.country, ...one.teamNames]).toEqual([before.name, before.country, before.teamNames[0], before.teamNames[0]]);
      expect([one.favourites.some((team) => lec.has(team)), one.favourites.some((team) => lck.has(team))]).toEqual([true, true]);
    }
  }, 60_000);

  test("a competition with no teams in data is said so, not skipped", async () => {
    const t = await world();
    // The LEC's teams are data (#376): a made-up LPL has none.
    const LPL = { ...LEC_2027, competition: { ...LEC_2027.competition, name: "LPL" } };
    await t.mutation(internal.world.season.loadSeason, { data: LPL });
    await expect(add(t, 1, [LCK, "LPL"])).rejects.toThrow("No LPL teams in data");
  });
});
