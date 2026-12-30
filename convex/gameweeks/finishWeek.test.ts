import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { asAdmin } from "../admin/access.setup";
import { SIM_SETTING } from "../admin/clock";
import { DRX, gameOnePlayer, OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { leaguepediaPage } from "../feeds/fixtures/leaguepedia.fixture";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { keepFinishes, pastSeasonsOf } from "../leagues/seasonFinishes";
import { signedInAs } from "../test.setup";
import { LCK, TWO_SPLITS } from "../world/season.fixture";
import { SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { splitCountOf } from "../../shared/region";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { unplayed } from "./listedSeries";
import { patchGameweek } from "./gameweek.setup";
import { ENTRIES_PER_PAGE } from "./pointsStore";
import { lckOeId, storeTeam } from "../world/teams.fixture";
import { BRO_SQUAD, KRX_OE_ID, loadCopies, loadSecondSeries, settleAll, T1_SQUAD, world, type Row } from "./pointsStore.fixture";

const DEADLINE = OE_GAME_1.startedAt - MS_PER_HOUR;
/** The week's Wednesday series is BRION v DRX as played; its Sunday one, the same games four days later. */
const TO_SUNDAY = 4 * MS_PER_DAY;
/** Or a second series the same day, as the LCK plays two. */
const LATER_THAT_DAY = 4 * MS_PER_HOUR;

/** BRION's five with T1's Doran at top, who has no game: bench 1, Rich, comes on for him once the week is final. */
const WITH_DORAN = BRO_SQUAD.map((row): Row => (row[0] === "top" ? ["top", "T1", "top", "Doran"] : row));

// The test database's clock never runs back, so each test starts before the gameweek's deadline.
beforeEach(() => vi.useFakeTimers({ now: DEADLINE - MS_PER_DAY, toFake: ["setTimeout", "Date"] }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** Gameweek 1 still to come, its Wednesday series alone stored, gameweek 2's deadline a week on, and two managers in Overall. */
async function week() {
  const w = await world();
  const { t, season } = w;
  for (const number of [1, 2, 3]) await patchGameweek(t, season, number, { state: "toCome", deadline: DEADLINE + (number - 1) * 7 * MS_PER_DAY });
  const ace = await w.entry("Ace", WITH_DORAN);
  const bea = await w.entry("Bea", T1_SQUAD);
  for (const [account, entry] of [["Ace", ace], ["Bea", bea]] as const) await signedInAs(t, account).mutation(internal.leagues.store.enterAutoLeagues, { entry });
  const wednesdayEnds = await t.run(async (ctx) => (await ctx.db.query("series").first())!.endedAt);
  const row = (gameweek = 1) => t.run(async (ctx) => (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", gameweek)).unique())!);
  const points = async (entry: Id<"entries">) =>
    (await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 1)).unique()))?.points ?? null;
  const overall = async (year = LCK.year) => {
    const league = await t.run(async (ctx) => (await ctx.db.query("leagues").collect()).find((one) => one.kind === "overall")!._id);
    return (await t.query(api.leagues.tablePage.leagueTablePage, { ...LCK, year, league, page: 1 }))!;
  };
  const alerts = async () => (await t.run((ctx) => ctx.db.query("alerts").collect())).map(({ kind, message }) => ({ kind, message }));
  const loadSecond = (later: number) => loadSecondSeries(t, later);
  return { ...w, ace, bea, wednesdayEnds, sundayEnds: wednesdayEnds + TO_SUNDAY, row, points, overall, alerts, loadSecond, loadSunday: () => loadSecond(TO_SUNDAY) };
}

describe("the sim's presses finish a week, with no state set by hand (#758)", () => {
  /** `week` on the sim, its clock just before the deadline and its second series `later` than the first. */
  async function sim(later = TO_SUNDAY) {
    const w = await week();
    const { t, season, loadSecond } = w;
    await loadSecond(later);
    await t.run(async (ctx) => {
      const { settings } = (await ctx.db.get(season))!;
      // The fixture's games are 2025's, and a replay reads the season of its game's year. The sim's series are final at once.
      await ctx.db.patch(season, { year: 2025, settings: { ...settings, live: { ...settings.live, replaySeconds: 60 }, settled: { ...settings.settled, finalAfterHours: 0 } } });
    });
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: DEADLINE - 1 });
    const press = async () => {
      const at = await t.run(async (ctx) => (await ctx.db.query("simClock").unique())!.now);
      await asAdmin(t).mutation(api.admin.sim.nextDay, { competition: "LCK", at });
    };
    const nextDay = async () => {
      await press();
      await t.finishAllScheduledFunctions(vi.runAllTimers);
    };

    /** The press's replays and jobs played on for `seconds`. */
    const playOn = async (seconds: number) => {
      for (let second = 0; second < seconds; second++) {
        await vi.advanceTimersByTimeAsync(MS_PER_SECOND);
        await t.finishInProgressScheduledFunctions();
      }
    };

    return { ...w, press, nextDay, playOn };
  }

  test("a Wednesday and Sunday week through Next day: Wednesday's series alone counts, then Sunday's ends it with a table and its auto-subs", async () => {
    const { t, ace, bea, row, points, overall, alerts, press, nextDay, playOn } = await sim();
    // Two of the day's three games a minute each: the third is still replaying (spec/15, The clock).
    await press();
    await playOn(150);
    expect((await t.run((ctx) => ctx.db.query("liveFrames").collect())).map((game) => game.state)).toEqual(["finished", "finished", "polling"]);
    expect(await points(ace)).toBeNull();
    expect(await asAdmin(t).query(api.admin.sim.simState, {})).toMatchObject({ playing: true, replaying: 1 });
    // Who holds each pick is known already, with nobody's points given away.
    const held = (await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, year: 2025, gameweek: 1 }))!;
    expect(held).toMatchObject({ managers: 2, average: null, highest: null });
    expect(held.picks.every((pick) => pick.points === 0)).toBe(true);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await asAdmin(t).query(api.admin.sim.simState, {})).toMatchObject({ playing: false, replaying: 0 });
    expect(await row()).toMatchObject({ state: "live", pointsIn: true });
    const wednesday = await points(ace);
    // BRO_SQUAD's 48 less Morgan's 8, Doran in his place: Rich isn't on for him yet.
    expect(wednesday).toBe(40);
    expect(await points(bea)).toBe(0);
    // The table moves with the series, the tier waiting for the week (spec/08, Overall tiers).
    expect((await overall(2025)).rows.map(({ teamName, total, hasTier }) => [teamName, total, hasTier])).toEqual([["Ace", 40, false], ["Bea", 0, false]]);

    await nextDay();
    expect(await row()).toMatchObject({ state: "final" });
    // Both series, and Rich's 4 in each.
    expect(await points(ace)).toBe(2 * (wednesday! + 4));
    expect((await overall(2025)).rows.map(({ teamName, rank, total }) => [teamName, rank, total])).toEqual([["Ace", 1, 88], ["Bea", 2, 0]]);
    expect(await alerts()).toEqual([]);
  });

  test("two series on one day: the table moves as each ends its replay, giving nothing of the second's away (Craig, 23 Dec 2026)", async () => {
    const { t, ace, points, overall, alerts, press, playOn } = await sim(LATER_THAT_DAY);
    await press();
    // The first series' three games have played, a minute each, and the second's first is on.
    await playOn(200);
    expect(await asAdmin(t).query(api.admin.sim.simState, {})).toMatchObject({ playing: true, replaying: 3 });
    expect(await points(ace)).toBe(40);
    expect((await overall(2025)).rows.map(({ teamName, total }) => [teamName, total])).toEqual([["Ace", 40], ["Bea", 0]]);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await asAdmin(t).query(api.admin.sim.simState, {})).toMatchObject({ playing: false, replaying: 0 });
    expect((await overall(2025)).rows[0]).toMatchObject({ teamName: "Ace", total: 88 });
    expect(await alerts()).toEqual([]);
  });

  // A replay's read that dies, as when the site is deployed, books no next one.
  test("a replay whose reads stopped coming is down after two quiet minutes, told once, and the press finishes", async () => {
    const { t, season, ace, points, alerts, press } = await sim();
    await press();
    await t.run((ctx) => ctx.db.insert("liveFrames", { esportsGameId: "DIED", season, state: "polling", since: DEADLINE, readAt: null, reading: null }));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await t.run((ctx) => ctx.db.query("liveFrames").collect())).map((game) => game.state)).toEqual(["finished", "finished", "finished", "down"]);
    expect(await points(ace)).toBe(40);
    expect(await asAdmin(t).query(api.admin.sim.simState, {})).toMatchObject({ playing: false, replaying: 0 });
    expect(await alerts()).toEqual([expect.objectContaining({ kind: "feedDown", message: expect.stringContaining("Replay of game DIED stopped: no new reading for 2 minutes") })]);
  });
});

describe("the live site's timer finishes a week (#758)", () => {
  /** `week` on the live site: both series listed on the league page, and the deadline's price move stored. */
  async function live({ listed = true, moved = true } = {}) {
    const w = await week();
    const { t, season } = w;
    await t.run(async (ctx) => {
      if (moved) await ctx.db.insert("priceMoves", { season, gameweek: 1, at: DEADLINE, moved: null });
      if (!listed) return;
      for (const [matchId, startsAt] of [["wednesday", OE_GAME_1.startedAt], ["sunday", OE_GAME_1.startedAt + TO_SUNDAY]] as const) {
        await ctx.db.insert("scheduledSeries", { season, matchId, teams: ["KRX", "BRO"], startsAt, games: [], state: "toCome", started: [] });
      }
    });
    /** The timer's run at `at`. */
    const runAt = async (at: number) => {
      vi.setSystemTime(at);
      await t.action(internal.gameweeks.finishWeek.watchWeeks, {});
    };
    const over = (matchId: string) =>
      t.run(async (ctx) => {
        const row = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", matchId)).unique())!;
        await ctx.db.patch(row._id, { state: "stopped" });
      });
    return { ...w, runAt, over };
  }

  test("live from its deadline, a series counts 3 hours after it ends, and the last makes the week final with its auto-subs", async () => {
    const { t, ace, wednesdayEnds, sundayEnds, row, points, overall, alerts, loadSunday, runAt, over } = await live();
    await runAt(DEADLINE - 1);
    expect((await row()).state).toBe("toCome");
    await runAt(DEADLINE);
    expect((await row()).state).toBe("live");
    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS - 1);
    expect(await points(ace)).toBeNull();
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(40);
    expect((await row()).state).toBe("live");
    expect(await overall()).toMatchObject({ week: 1, rows: [{ teamName: "Ace", hasTier: false }, { teamName: "Bea", hasTier: false }] });

    await loadSunday();
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS - 1);
    expect(await points(ace)).toBe(40);
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
    expect((await overall()).rows.map(({ teamName, rank }) => [teamName, rank])).toEqual([["Ace", 1], ["Bea", 2]]);
    expect(await alerts()).toEqual([]);
    // Gameweek 2 is still to come, so the season hasn't ended.
    expect(await t.run((ctx) => ctx.db.query("seasonFinishes").collect())).toEqual([]);
  });

  describe("the season's last gameweek (spec/08, Overall tiers)", () => {
    const LAST_SPLIT = splitCountOf(LCK.competition, LCK.year)!;
    /** `live` with gameweek 1 the only one stored, in the season's last split or `split`, each manager's kept finish, and a manager's Past seasons. */
    async function lastWeek(split = LAST_SPLIT) {
      const w = await live();
      const { t, season } = w;
      const later = () => t.run((ctx) => ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).gt("number", 1)).collect());
      const laterWeeks = await later();
      await t.run(async (ctx) => {
        for (const { _id } of laterWeeks) await ctx.db.delete(_id);
      });
      await patchGameweek(t, season, 1, { split });
      const finishes = async () => (await t.run((ctx) => ctx.db.query("seasonFinishes").collect())).map(({ entry, rank, tier }) => ({ entry, rank, tier }));
      const past = (entry: Id<"entries">) => t.run(async (ctx) => pastSeasonsOf(ctx, (await ctx.db.get(entry))!.manager, (await ctx.db.get(season))!.competition));
      /** Both series over and final: the timer's run that ends the week. */
      const endWeek = async () => {
        await w.loadSunday();
        await w.over("wednesday");
        await w.over("sunday");
        await w.runAt(w.sundayEnds + SPEC_FINAL_AFTER_MS);
      };
      /** Gameweek 2 loaded again, as a season file with a later split would. */
      const loadLater = () => t.run(async (ctx) => {
        const { number, deadline, state } = laterWeeks[0]!;
        await ctx.db.insert("gameweeks", { season, number, split, deadline, state });
      });
      return { ...w, finishes, past, endWeek, loadLater };
    }

    test("turning final, it keeps every manager's final rank and tier, and their profile lists the season", async () => {
      const { ace, bea, wednesdayEnds, row, finishes, past, endWeek, runAt, over, alerts } = await lastWeek();
      await over("wednesday");
      await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
      expect(await finishes()).toEqual([]);
      expect(await past(ace)).toEqual([]);

      await endWeek();
      expect((await row()).state).toBe("final");
      // Of two managers, 1st is Challenger and 2nd Grandmaster: each top tier has a least size.
      expect(await finishes()).toEqual([
        { entry: ace, rank: 1, tier: { tier: "challenger", division: null } },
        { entry: bea, rank: 2, tier: { tier: "grandmaster", division: null } },
      ]);
      expect(await past(ace)).toEqual([{ season: "LCK 2027", tier: { tier: "challenger", division: null }, rank: 1 }]);
      expect(await past(bea)).toEqual([{ season: "LCK 2027", tier: { tier: "grandmaster", division: null }, rank: 2 }]);
      expect(await alerts()).toEqual([]);
    });

    test("more managers than a page holds are ranked on one table, and keeping them again adds no row", async () => {
      const { t, season, ace, bea, finishes } = await lastWeek();
      const managers = ENTRIES_PER_PAGE + 5;
      await t.run(async (ctx) => {
        const { manager, favouriteTeam, firstGameweek, bank } = (await ctx.db.get(ace))!;
        const league = (await ctx.db.query("leagues").collect()).find((one) => one.kind === "overall")!._id;
        const entries = [ace, bea];
        while (entries.length < managers) {
          const added = await ctx.db.insert("entries", { manager, season, teamName: `Team ${entries.length}`, favouriteTeam, firstGameweek, bank });
          await ctx.db.insert("leagueEntries", { league, entry: added });
          entries.push(added);
        }
        // The last to join has the most points.
        for (const [points, one] of entries.entries()) await ctx.db.insert("entryGameweeks", { season, entry: one, gameweek: 1, points, hitPoints: 0, state: "final" });
      });
      for (let keeping = 0; keeping < 2; keeping++) await t.action((ctx) => keepFinishes(ctx, season));
      const kept = await finishes();
      expect(kept.map(({ rank }) => rank)).toEqual(Array.from({ length: managers }, (_, i) => i + 1));
      expect(kept.at(-1)).toEqual({ entry: ace, rank: managers, tier: { tier: "iron", division: 4 } });
    });

    test("a split's last gameweek ends no season while splits are to come, their gameweeks not stored yet (#1077)", async () => {
      const { t, season, ace, row, finishes, past, endWeek } = await lastWeek(1);
      expect(LAST_SPLIT).toBe(3);
      await endWeek();
      expect((await row()).state).toBe("final");
      expect(await finishes()).toEqual([]);
      // Finishes kept too early, as they were before, aren't listed either.
      await t.action((ctx) => keepFinishes(ctx, season));
      expect(await past(ace)).toEqual([]);
      await patchGameweek(t, season, 1, { split: LAST_SPLIT });
      expect(await past(ace)).toHaveLength(1);
    });

    test("a season with a later gameweek loaded since hasn't ended: it is no past season", async () => {
      const { ace, past, endWeek, loadLater } = await lastWeek();
      await endWeek();
      expect(await past(ace)).toHaveLength(1);
      await loadLater();
      expect(await past(ace)).toEqual([]);
    });

    test("an earlier week settling after the season's last keeps every final rank and tier again, from the table as it now stands (#1315)", async () => {
      const { t, season, ace, bea, row, finishes, endWeek, loadLater, alerts } = await lastWeek();
      await loadLater();
      await patchGameweek(t, season, 2, { state: "final", pointsIn: true });
      // Gameweek 2 final with no one scoring, and the finishes it kept, gameweek 1's points not in.
      const stale = [{ entry: bea, rank: 1, tier: { tier: "challenger", division: null } }, { entry: ace, rank: 2, tier: { tier: "grandmaster", division: null } }] as const;
      await t.run(async (ctx) => {
        for (const one of stale) {
          await ctx.db.insert("entryGameweeks", { season, entry: one.entry, gameweek: 2, points: 0, hitPoints: 0, state: "final" });
          await ctx.db.insert("seasonFinishes", { season, manager: (await ctx.db.get(one.entry))!.manager, ...one });
        }
      });
      await endWeek();
      expect(await alerts()).toEqual([]);
      expect((await row()).state).toBe("final");
      expect(await finishes()).toEqual([
        { entry: bea, rank: 2, tier: { tier: "grandmaster", division: null } },
        { entry: ace, rank: 1, tier: { tier: "challenger", division: null } },
      ]);
    });

    test("a keeping that fails leaves the week open with one alert, and the next run keeps them", async () => {
      const { t, season, ace, sundayEnds, row, finishes, endWeek, runAt, alerts } = await lastWeek();
      const { settings } = await t.run(async (ctx) => (await ctx.db.get(season))!);
      // Cut-offs whose last line isn't everyone can't give a tier.
      await t.run((ctx) => ctx.db.patch(season, { settings: { ...settings, tierCutoffs: settings.tierCutoffs.slice(0, -1) } }));
      await endWeek();
      expect((await row()).state).toBe("live");
      expect(await finishes()).toEqual([]);
      expect(await alerts()).toEqual([{ kind: "weekStuck", message: expect.stringContaining("The last tier cut-off must be 100%.") }]);

      await t.run((ctx) => ctx.db.patch(season, { settings }));
      await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
      expect((await row()).state).toBe("final");
      expect(await finishes()).toEqual([expect.objectContaining({ entry: ace, rank: 1 }), expect.objectContaining({ rank: 2 })]);
    });
  });

  test("Split 1's last gameweek turning final keeps Overall's Legend and Rise (spec/08, Legend and Rise)", async () => {
    const { t, season, ace, bea, sundayEnds, row, loadSunday, runAt, over } = await live();
    await t.run(async (ctx) => {
      await ctx.db.patch(season, { splits: TWO_SPLITS });
      for (const later of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).gt("number", 1)).collect()) await ctx.db.patch(later._id, { split: 2 });
    });
    const groups = async () => (await t.run((ctx) => ctx.db.query("overallGroups").collect())).map(({ entry, group }) => [entry, group]);
    await runAt(DEADLINE);
    await loadSunday();
    await over("wednesday");
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect((await row()).state).toBe("final");
    expect(await groups()).toEqual([[ace, "legend"], [bea, "rise"]]);
  });

  // spec/11, What moves when; spec/10, Gameweeks: final, the auto-subs settle and ranks lock.
  test("tables that fail to keep as Split 1's last week turns final are kept by the next run, auto-subs in, the Split 1 tab too (#1168)", async () => {
    const { t, season, ace, wednesdayEnds, sundayEnds, row, alerts, loadSunday, runAt, over } = await live();
    await t.run(async (ctx) => {
      await ctx.db.patch(season, { splits: TWO_SPLITS });
      for (const later of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).gt("number", 1)).collect()) await ctx.db.patch(later._id, { split: 2 });
    });
    const league = await t.run(async (ctx) => (await ctx.db.query("leagues").collect()).find((one) => one.kind === "overall")!._id);
    const totals = async (split?: number) =>
      (await t.query(api.leagues.tablePage.leagueTablePage, { ...LCK, league, split, page: 1 }))!.rows.map(({ entry, total }) => [entry, total]);
    await runAt(DEADLINE);
    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await totals()).toContainEqual([ace, 40]);
    // A table holds one build: a second is a data fault its keeping throws on.
    const doubled = await t.run(async (ctx) => {
      const builds = await ctx.db.query("leagueTableBuilds").withIndex("by_tab", (q) => q.eq("league", league)).collect();
      return Promise.all(builds.map(({ season, league, tab, build, builtAt, upTo, size, members, before }) => ctx.db.insert("leagueTableBuilds", { season, league, tab, build, builtAt, upTo, size, members, before })));
    });
    await loadSunday();
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await row()).toMatchObject({ state: "final", tablesDue: true });
    expect(await alerts()).toEqual([{ kind: "weekStuck", message: expect.stringContaining("gameweek 1's league tables weren't kept") }]);
    await t.run(async (ctx) => {
      for (const id of doubled) await ctx.db.delete(id);
    });
    expect(await totals()).toContainEqual([ace, 40]);

    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS + 5 * MS_PER_MINUTE);
    expect((await row()).tablesDue).toBeUndefined();
    // Rich on for Doran: 88, the auto-subs in.
    expect(await totals()).toContainEqual([ace, 88]);
    expect(await totals(1)).toContainEqual([ace, 88]);
  });

  // spec/08, The Leagues page: Overall's Captains and buffs by tier, from gameweek 2.
  test("the next week's deadline counts Captains and buffs by tier, in the tiers held then; the first week's counts none", async () => {
    const { t, season, sundayEnds, loadSunday, runAt, over } = await live();
    const panel = (gameweek: number) => t.query(api.leagues.tierPicksStore.tierPicksOf, { ...LCK, gameweek });
    await runAt(DEADLINE);
    await loadSunday();
    await over("wednesday");
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await panel(1)).toBeNull();
    expect(await panel(2)).toBeNull();
    // Its price move has run, which a week's first step waits for.
    await t.run((ctx) => ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: 0 }));
    await runAt(DEADLINE + 7 * MS_PER_DAY);
    const counted = (await panel(2))!.rows.filter(({ managers }) => managers > 0);
    // Of two, 1st is Challenger and 2nd Grandmaster.
    expect(counted.map(({ tier, managers, captain }) => [tier, managers, captain?.share])).toEqual([["challenger", 1, 100], ["grandmaster", 1, 100]]);
    await runAt(DEADLINE + 7 * MS_PER_DAY + MS_PER_HOUR);
    expect(await t.run((ctx) => ctx.db.query("tierPicks").collect())).toHaveLength(1);
  });

  test("a tier count that fails doesn't hold up the week: its step goes on, and the admin is told", async () => {
    const { t, season, sundayEnds, alerts, loadSunday, runAt, over } = await live();
    await runAt(DEADLINE);
    await loadSunday();
    await over("wednesday");
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await alerts()).toEqual([]);
    await t.run(async (ctx) => {
      await ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: 0 });
      // A gameweek holds one count: a second is a data fault its read throws on.
      for (let i = 0; i < 2; i++) await ctx.db.insert("tierPicks", { season, gameweek: 2, rows: [] });
    });
    await runAt(DEADLINE + 7 * MS_PER_DAY);
    expect(await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 2 })).toMatchObject({ managers: 2 });
    expect(await alerts()).toEqual([{ kind: "weekStuck", message: expect.stringContaining("gameweek 2's Captains and buffs by tier weren't counted") }]);
  });

  test("who holds each pick is counted at the deadline, with no table moved; the Average and Highest come with the first final series, and the auto-subs with the last", async () => {
    const { t, ace, wednesdayEnds, sundayEnds, points, row, loadSunday, runAt, over } = await live();
    const figures = () => t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 });
    const rich = async () => (await figures())!.picks.find((pick) => pick.key.includes("Rich"));
    await runAt(DEADLINE - 1);
    expect(await figures()).toBeNull();
    await runAt(DEADLINE);
    expect(await figures()).toMatchObject({ managers: 2, average: null, captain: null, highest: null });
    expect((await figures())!.picks.find((pick) => pick.key.includes("Clozer"))).toMatchObject({ points: 0, effectiveOwnership: 0.75, counting: 1 });
    expect(await points(ace)).toBeNull();
    expect((await row()).pointsIn).toBeUndefined();

    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await figures()).toMatchObject({ average: 20, highest: { points: 40, team: { entry: ace, teamName: "Ace" } } });
    expect(await rich()).toMatchObject({ points: 4, counting: 0 });
    await loadSunday();
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await figures()).toMatchObject({ average: 44, highest: { points: 88 } });
    expect(await rich()).toMatchObject({ points: 8, counting: 1 });
  });

  test("a run with nothing new stores nothing; a corrected series is counted again", async () => {
    const { t, ace, wednesdayEnds, points, runAt, over } = await live();
    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    await t.run(async (ctx) => {
      const row = (await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", ace).eq("gameweek", 1)).unique())!;
      await ctx.db.patch(row._id, { points: 999 });
    });
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
    expect(await points(ace)).toBe(999);
    // Clozer, Ace's Captain, given 5 more kills in game 1.
    const clozer = gameOnePlayer("Clozer").raw;
    const rows = OE_FIXTURE_ROWS.map((row) => ({ ...row, teamid: row.teamid === DRX ? KRX_OE_ID : row.teamid!, ...(row === clozer && { kills: String(Number(row.kills) + 5) }) }));
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });
    await settleAll(t);
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS + 2 * MS_PER_HOUR);
    const corrected = await points(ace);
    expect(corrected).toBeGreaterThan(40);
    expect(corrected).toBeLessThan(999);
  });

  test("a series the page still has going on holds the week open, whatever the file says", async () => {
    const { sundayEnds, row, loadSunday, runAt, over } = await live();
    await loadSunday();
    await over("wednesday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect((await row()).state).toBe("live");
    await over("sunday");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect((await row()).state).toBe("final");
  });

  test("a series stored 1-0 against 1-2 on the page isn't final and moves no table; it counts once all three games are in (#1050)", async () => {
    const { t, ace, sundayEnds, row, points, overall, runAt, over } = await live();
    await over("wednesday");
    await runAt(sundayEnds - TO_SUNDAY + SPEC_FINAL_AFTER_MS);
    const table = await overall();
    await loadSecondSeries(t, TO_SUNDAY, 1);
    await t.run(async (ctx) => {
      const sunday = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
      await ctx.db.patch(sunday._id, { wins: [1, 2], state: "stopped" });
    });
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect((await row()).state).toBe("live");
    expect(await points(ace)).toBe(40);
    expect(await overall()).toEqual(table);
    await loadSecondSeries(t, TO_SUNDAY);
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
  });

  test("a 1-0 cut short, its listing moved two days on and games 2 and 3 played there, is one 1-2 series: nothing final before, then the week (#1171)", async () => {
    const { t, season, ace, wednesdayEnds, sundayEnds, row, points, runAt, over } = await live();
    const toFriday = TO_SUNDAY - 2 * MS_PER_DAY;
    await t.run(async (ctx) => {
      // The listings are looked up in the season of the games' year, which is the fixture's 2025.
      await ctx.db.patch(season, { year: 2025 });
      const sunday = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
      await ctx.db.patch(sunday._id, { bestOf: 3, wins: [1, 0] });
    });
    await over("wednesday");
    await loadSecondSeries(t, toFriday, 1);
    await runAt(wednesdayEnds + toFriday + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(40);
    expect((await row()).state).toBe("live");
    await loadSecondSeries(t, TO_SUNDAY, OE_FIXTURE_GAMES.length, 1);
    await t.run(async (ctx) => {
      const sunday = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
      await ctx.db.patch(sunday._id, { wins: [1, 2], state: "stopped" });
    });
    const stored = await t.run((ctx) => ctx.db.query("series").collect());
    expect(stored.map(({ score }) => score)).toEqual([[1, 2], [1, 2]]);
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS - 1);
    expect((await row()).state).toBe("live");
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
  });

  test("a game 2 halted and abandoned with BRION ahead, its listing moved two days on and games 2 and 3 played there: one 1-2 series, the week final (#1330)", async () => {
    const { t, season, ace, sundayEnds, row, points, runAt, over } = await live();
    const toFriday = TO_SUNDAY - 2 * MS_PER_DAY;
    await t.run(async (ctx) => {
      await ctx.db.patch(season, { year: 2025 });
      const sunday = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
      await ctx.db.patch(sunday._id, { bestOf: 3, wins: [1, 2], state: "stopped" });
    });
    await over("wednesday");
    // Friday's game 1, then a game 2 the file has as BRION's: a copy of game 1, numbered 2, an hour on.
    await loadCopies(t, "second", [{ game: 0, later: toFriday }, { game: 0, later: toFriday + MS_PER_HOUR, number: 2 }]);
    await loadSecondSeries(t, TO_SUNDAY, OE_FIXTURE_GAMES.length, 1);
    const stored = await t.run((ctx) => ctx.db.query("series").collect());
    expect(stored.map(({ score }) => score)).toEqual([[1, 2], [1, 2]]);
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
  });

  test("a 1-0 stopped on hours, then listed again past the next deadline and finished there, counts in game 1's week; the next week doesn't wait for it (#1194)", async () => {
    const { t, season, ace, wednesdayEnds, sundayEnds, row, points, runAt, over } = await live();
    /** Sunday's listing moved on into gameweek 2, games 2 and 3 played there. */
    const toNextWeek = TO_SUNDAY + 4 * MS_PER_DAY;
    const sunday = (patch: { startsAt?: number; wins: number[]; state: "toCome" | "stopped" }) =>
      t.run(async (ctx) => {
        const listing = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
        await ctx.db.patch(listing._id, { bestOf: 3, ...patch });
      });
    await t.run((ctx) => ctx.db.patch(season, { year: 2025 }));
    await over("wednesday");
    await loadSecondSeries(t, TO_SUNDAY, 1);
    await sunday({ wins: [1, 0], state: "stopped" });
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
    expect(await points(ace)).toBe(40);
    expect((await row()).state).toBe("live");

    await sunday({ startsAt: OE_GAME_1.startedAt + toNextWeek, wins: [1, 0], state: "toCome" });
    await loadSecondSeries(t, toNextWeek, OE_FIXTURE_GAMES.length, 1);
    await sunday({ wins: [1, 2], state: "stopped" });
    // Gameweek 2's own series, a forfeit of the same pair four days on.
    const forfeitAt = OE_GAME_1.startedAt + toNextWeek + 4 * MS_PER_DAY;
    await t.run(async (ctx) => {
      const { teams } = (await ctx.db.query("series").first())!;
      await ctx.db.insert("series", { forfeitAt, startedAt: forfeitAt, teams, score: [2, 0], endedAt: forfeitAt, settledStatsIn: true, waiting: [] });
      await ctx.db.insert("scheduledSeries", { season, matchId: "forfeit", teams: ["KRX", "BRO"], startsAt: forfeitAt, games: [], state: "stopped", wins: [2, 0], started: [] });
      await ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: null });
    });
    await runAt(wednesdayEnds + toNextWeek + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
    await runAt(forfeitAt + SPEC_FINAL_AFTER_MS);
    expect((await row(2)).state).toBe("final");
  });

  describe("a 1-0 halted in gameweek 1, finished in gameweek 2, whose last stats come after gameweek 2 is final (#1271)", () => {
    /** Games 2 and 3 of Sunday's series, moved on into gameweek 2. */
    const toNextWeek = TO_SUNDAY + 4 * MS_PER_DAY;
    /** Gameweek 2's own series, a forfeit a day after them, the last it waits for. */
    const forfeitAt = OE_GAME_1.startedAt + toNextWeek + MS_PER_DAY;
    const copyId = (game: number) => `${OE_FIXTURE_GAMES[game]!.gameId}-second`;

    /** Sunday's game 1 stored, its listing moved on and over at 1-2, and gameweek 2 final on its forfeit. */
    async function halted(beforeFinal: (w: Awaited<ReturnType<typeof live>>) => Promise<void>) {
      const w = await live();
      const { t, season, row, runAt, over } = w;
      const sunday = (patch: { startsAt?: number; wins: number[]; state: "toCome" | "stopped" }) =>
        t.run(async (ctx) => {
          const listing = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
          await ctx.db.patch(listing._id, { bestOf: 3, ...patch });
        });
      await t.run(async (ctx) => {
        await ctx.db.patch(season, { year: 2025 });
        const t1 = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", lckOeId("T1"))).unique())!._id;
        await ctx.db.insert("series", { forfeitAt, startedAt: forfeitAt, teams: [t1, await storeTeam(ctx, "GEN")], score: [2, 0], endedAt: forfeitAt, settledStatsIn: true, waiting: [] });
        await ctx.db.insert("scheduledSeries", { season, matchId: "forfeit", teams: ["T1", "GEN"], startsAt: forfeitAt, games: [], state: "stopped", wins: [2, 0], started: [] });
        await ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: null });
      });
      await over("wednesday");
      await loadSecondSeries(t, TO_SUNDAY, 1);
      await sunday({ startsAt: OE_GAME_1.startedAt + toNextWeek, wins: [1, 0], state: "toCome" });
      await beforeFinal(w);
      await sunday({ wins: [1, 2], state: "stopped" });
      await runAt(forfeitAt + SPEC_FINAL_AFTER_MS);
      expect((await row(2)).state).toBe("final");
      expect((await row()).state).toBe("live");
      const weekTwo = () => t.run(async (ctx) => (await ctx.db.query("entryGameweeks").collect()).filter((one) => one.gameweek === 2).map(({ entry, points }) => ({ entry, points })));
      return { ...w, weekTwo, finalPoints: await weekTwo() };
    }

    const page = (t: Awaited<ReturnType<typeof live>>["t"], game: number) =>
      t.mutation(internal.feeds.load.loadLeaguepedia, { gameId: copyId(game), key: leaguepediaGameKey(copyId(game)), payload: leaguepediaPage(OE_FIXTURE_GAMES[game]!.gameId), league: OE_FIXTURE_LEAGUE });

    test("game 3's page is kept, gameweek 1 goes final with the full series, and gameweek 2's points don't move", async () => {
      const { t, ace, row, points, runAt, weekTwo, finalPoints } = await halted(async ({ t }) => {
        await loadSecondSeries(t, toNextWeek, OE_FIXTURE_GAMES.length, 1);
        for (const game of [0, 1]) expect(await page(t, game)).toEqual({ kept: false });
      });
      expect(await t.run(async (ctx) => (await ctx.db.query("series").collect()).find((one) => one.forfeitAt === undefined && one.settledStatsIn === false)?.score)).toEqual([1, 2]);
      expect(await page(t, 2)).toEqual({ kept: false });
      await runAt(forfeitAt + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
      // The file's 88, and 2 more from the pages' steal and solo kills.
      expect(await points(ace)).toBe(90);
      expect((await row()).state).toBe("final");
      expect(finalPoints).not.toEqual([]);
      expect(await weekTwo()).toEqual(finalPoints);
    });

    test("games 2 and 3 arriving then are stored in game 1's series, and gameweek 1 goes final with it", async () => {
      const { t, ace, row, points, runAt, alerts, weekTwo, finalPoints } = await halted(async () => {});
      await loadSecondSeries(t, toNextWeek, OE_FIXTURE_GAMES.length, 1);
      expect(await t.run(async (ctx) => (await ctx.db.query("series").collect()).filter((one) => one.forfeitAt === undefined).map(({ score }) => score))).toEqual([[1, 2], [1, 2]]);
      await runAt(forfeitAt + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
      expect(await points(ace)).toBe(88);
      expect((await row()).state).toBe("final");
      expect(await weekTwo()).toEqual(finalPoints);
      expect((await alerts()).map(({ kind }) => kind)).not.toContain("fetchFailed");
    });

    test("with no game 1 stored, games 2 and 3 count by the game 1 the page kept: refused once its week is final, though theirs is open", async () => {
      const { t, season, alerts } = await live();
      await t.run((ctx) => ctx.db.patch(season, { year: 2025 }));
      const page = (startsAt: number) =>
        t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, year: 2025, series: [{ matchId: "sunday", teams: ["KRX", "BRO"], startsAt, wins: [1, 0], bestOf: 3, over: false, games: [] }] });
      await page(OE_GAME_1.startedAt + TO_SUNDAY);
      await page(OE_GAME_1.startedAt + toNextWeek);
      await patchGameweek(t, season, 1, { state: "final" });
      await loadSecondSeries(t, toNextWeek, OE_FIXTURE_GAMES.length, 1);
      expect(await t.run(async (ctx) => (await ctx.db.query("games").collect()).filter((one) => one.oeId.endsWith("-second")))).toEqual([]);
      expect((await alerts()).filter(({ kind }) => kind === "fetchFailed")).toHaveLength(2);
    });
  });

  test("a 1-0 on the page with nothing stored, moved past the next deadline, keeps game 1's week waiting; the next week goes final on its own series (#1270)", async () => {
    const { t, season, ace, wednesdayEnds, sundayEnds, row, points, runAt, over, alerts } = await live();
    const sundayStart = OE_GAME_1.startedAt + TO_SUNDAY;
    /** The rest of Sunday's series, moved to gameweek 2's Friday. */
    const toFriday = TO_SUNDAY + 5 * MS_PER_DAY;
    const fridayStart = OE_GAME_1.startedAt + toFriday;
    /** Gameweek 2's own series, a forfeit two days after the Friday. */
    const forfeitAt = fridayStart + 2 * MS_PER_DAY;
    await t.run(async (ctx) => {
      await ctx.db.patch(season, { year: 2025 });
      const t1 = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", lckOeId("T1"))).unique())!._id;
      await ctx.db.insert("series", { forfeitAt, startedAt: forfeitAt, teams: [t1, await storeTeam(ctx, "GEN")], score: [2, 0], endedAt: forfeitAt, settledStatsIn: true, waiting: [] });
      await ctx.db.insert("scheduledSeries", { season, matchId: "forfeit", teams: ["T1", "GEN"], startsAt: forfeitAt, games: [], state: "stopped", wins: [2, 0], started: [] });
      await ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: null });
    });
    const page = (startsAt: number, wins: number[], isOver = false) =>
      t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, year: 2025, series: [{ matchId: "sunday", teams: ["KRX", "BRO"], startsAt, wins, bestOf: 3, over: isOver, games: [] }] });
    await over("wednesday");
    await page(sundayStart, [1, 0]);
    await page(fridayStart, [1, 0]);
    expect(fridayStart).toBeGreaterThan((await row(2)).deadline);
    await runAt(sundayEnds + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
    expect(await points(ace)).toBe(40);
    expect((await row()).state).toBe("live");

    // Monday's file brings game 1; Friday's games 2 and 3 come after.
    await loadSecondSeries(t, TO_SUNDAY, 1);
    await loadSecondSeries(t, toFriday, OE_FIXTURE_GAMES.length, 1);
    await page(fridayStart, [1, 2], true);
    const stored = await t.run(async (ctx) => (await ctx.db.query("series").collect()).filter((one) => one.forfeitAt === undefined));
    expect(stored.map(({ score }) => score)).toEqual([[1, 2], [1, 2]]);
    await runAt(wednesdayEnds + toFriday + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(88);
    expect((await row()).state).toBe("final");
    await runAt(forfeitAt + SPEC_FINAL_AFTER_MS);
    expect((await row(2)).state).toBe("final");
    expect((await alerts()).map(({ kind }) => kind)).toEqual([]);
  });

  describe("a best of 3 over on its own listing, then a best of 5 of the same pair 6 days 22 hours on in the next week (#1267)", () => {
    /** The rematch's start, from Sunday's: under the week a halted series may be listed again within. */
    const TO_REMATCH = 6 * MS_PER_DAY + 22 * MS_PER_HOUR;
    /** Gameweek 2's other series, the day before the rematch. */
    const TO_SATURDAY = TO_REMATCH - MS_PER_DAY;
    /** The fixture's games by who won them: BRION its game 1, KRX the other two. */
    const [BRO_WIN, KRX_WIN, KRX_WIN_AGAIN] = [0, 1, 2];
    test.each([
      ["2-1", [{ game: BRO_WIN }, { game: KRX_WIN }, { game: KRX_WIN_AGAIN }], [2, 1]],
      ["2-0", [{ game: KRX_WIN, number: 1 }, { game: KRX_WIN_AGAIN, number: 2 }], [2, 0]],
    ])("KRX win %s on Sunday: the next week waits for the best of 5 after its other series is final, then counts it and goes final", async (_, sundayGames, wins) => {
      const { t, season, sundayEnds, row, runAt, over } = await live();
      await t.run(async (ctx) => {
        await ctx.db.patch(season, { year: 2025 });
        const sunday = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "sunday")).unique())!;
        await ctx.db.patch(sunday._id, { bestOf: 3, wins, state: "stopped" });
      });
      await over("wednesday");
      await loadCopies(t, "sunday", sundayGames.map((one) => ({ ...one, later: TO_SUNDAY })));
      await runAt(sundayEnds + SPEC_FINAL_AFTER_MS + MS_PER_HOUR);
      expect((await row()).state).toBe("final");

      const sundayStart = OE_GAME_1.startedAt + TO_SUNDAY;
      const saturdayAt = sundayStart + TO_SATURDAY;
      await t.run(async (ctx) => {
        const t1 = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", lckOeId("T1"))).unique())!._id;
        await ctx.db.insert("series", { forfeitAt: saturdayAt, startedAt: saturdayAt, teams: [t1, await storeTeam(ctx, "GEN")], score: [2, 0], endedAt: saturdayAt, settledStatsIn: true, waiting: [] });
        await ctx.db.insert("scheduledSeries", { season, matchId: "saturday", teams: ["T1", "GEN"], startsAt: saturdayAt, games: [], state: "stopped", wins: [2, 0], started: [] });
        await ctx.db.insert("scheduledSeries", { season, matchId: "rematch", teams: ["KRX", "BRO"], startsAt: sundayStart + TO_REMATCH, bestOf: 5, games: [], state: "toCome", started: [] });
        await ctx.db.insert("priceMoves", { season, gameweek: 2, at: DEADLINE + 7 * MS_PER_DAY, moved: null });
      });
      await runAt(saturdayAt + SPEC_FINAL_AFTER_MS);
      expect((await row(2)).state).toBe("live");

      // BRION's game 1, KRX's 2 and 3, and KRX's game 3 again as game 4, two hours on: 3-1 to KRX.
      const rematch = TO_SUNDAY + TO_REMATCH;
      const fourth = { game: KRX_WIN_AGAIN, later: rematch + 2 * MS_PER_HOUR, number: 4 };
      await loadCopies(t, "rematch", [...[BRO_WIN, KRX_WIN, KRX_WIN_AGAIN].map((game) => ({ game, later: rematch })), fourth]);
      await t.run(async (ctx) => {
        const listing = (await ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", "rematch")).unique())!;
        await ctx.db.patch(listing._id, { wins: [3, 1], state: "stopped" });
      });
      const stored = await t.run(async (ctx) => (await ctx.db.query("series").withIndex("by_startedAt", (q) => q.gt("startedAt", saturdayAt)).collect()).filter((one) => one.forfeitAt === undefined));
      expect(stored.map(({ score }) => [...score].sort())).toEqual([[1, 3]]);
      const rematchEnds = stored[0]!.endedAt;
      await runAt(rematchEnds + SPEC_FINAL_AFTER_MS - 1);
      expect((await row(2)).state).toBe("live");
      await runAt(rematchEnds + SPEC_FINAL_AFTER_MS);
      expect((await row(2)).state).toBe("final");
    });
  });

  describe("a week left with no series holds up nothing after it (spec/16: a week with no series is no gameweek; #1314)", () => {
    /** An entry's points row in `gameweek`: its points and History's rank and move. */
    const kept = (t: Awaited<ReturnType<typeof live>>["t"], entry: Id<"entries">, gameweek: number) =>
      t.run(async (ctx) => {
        const one = await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique();
        return one === null ? null : { points: one.points, rank: one.rank, rankMove: one.rankMove };
      });
    const priceMoved = (t: Awaited<ReturnType<typeof live>>["t"], season: Id<"seasons">, gameweek: number, at: number) =>
      t.run((ctx) => ctx.db.insert("priceMoves", { season, gameweek, at, moved: null }));

    test("week 2's series all moved into week 3: week 3's tables and History ranks are kept, and week 2 turns final with no alert", async () => {
      const { t, season, ace, bea, wednesdayEnds, row, overall, alerts, runAt } = await live({ listed: false });
      for (const gameweek of [2, 3]) await priceMoved(t, season, gameweek, DEADLINE + (gameweek - 1) * 7 * MS_PER_DAY);
      await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
      await runAt(DEADLINE + 7 * MS_PER_DAY);
      expect((await row()).state).toBe("final");
      expect((await row(2)).state).toBe("live");
      const week1 = (await kept(t, ace, 1))!.points;

      // Sunday's series, moved two weeks on into week 3.
      const toWeek3 = TO_SUNDAY + 14 * MS_PER_DAY;
      await loadSecondSeries(t, toWeek3);
      await runAt(wednesdayEnds + toWeek3 + SPEC_FINAL_AFTER_MS);
      expect((await row(2)).state).toBe("final");
      expect((await row(2)).pointsIn).toBeUndefined();
      expect(await kept(t, ace, 2)).toBeNull();
      const week3 = (await kept(t, ace, 3))!.points;
      expect(week3).toBeGreaterThan(0);
      expect(await overall()).toMatchObject({ week: 3, rows: [{ teamName: "Ace", total: week1 + week3 }, { teamName: "Bea", total: 0 }] });

      await runAt(DEADLINE + 21 * MS_PER_DAY);
      expect((await row(3)).state).toBe("final");
      expect(await kept(t, ace, 3)).toMatchObject({ rank: 1, rankMove: 0 });
      expect(await kept(t, bea, 3)).toMatchObject({ rank: 2, rankMove: 0 });
      expect(await alerts()).toEqual([]);
    });

    test("week 1 left with no series: week 2's tables and History ranks are kept while it is live, and it then turns final with no alert", async () => {
      const { t, season, ace, bea, sundayEnds, row, overall, alerts, loadSunday, runAt, over } = await live();
      // Week 2 starts before the Wednesday series, so both are in it and week 1 has none.
      await patchGameweek(t, season, 2, { deadline: DEADLINE + 30 * MS_PER_MINUTE });
      await priceMoved(t, season, 2, DEADLINE + 30 * MS_PER_MINUTE);
      await loadSunday();
      await over("wednesday");
      await over("sunday");
      await runAt(sundayEnds + SPEC_FINAL_AFTER_MS);
      expect((await row()).state).toBe("live");
      expect((await row(2)).state).toBe("final");
      expect(await overall()).toMatchObject({ week: 2, rows: [{ teamName: "Ace", total: 88 }, { teamName: "Bea", total: 0 }] });
      expect(await kept(t, ace, 2)).toEqual({ points: 88, rank: 1, rankMove: 0 });
      expect(await kept(t, bea, 2)).toEqual({ points: 0, rank: 2, rankMove: 0 });

      await runAt(DEADLINE + 7 * MS_PER_DAY);
      expect((await row()).state).toBe("final");
      expect(await kept(t, ace, 1)).toBeNull();
      expect(await alerts()).toEqual([]);
    });
  });

  test("a week the page never listed waits out its week, in case a series is still to come", async () => {
    const { wednesdayEnds, row, runAt } = await live({ listed: false });
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect((await row()).state).toBe("live");
    await runAt(DEADLINE + 7 * MS_PER_DAY);
    expect((await row()).state).toBe("final");
  });

  test("a week still open after 7 days tells an admin what it waits for, once", async () => {
    const { row, alerts, runAt, over } = await live();
    await over("wednesday");
    await runAt(DEADLINE + 7 * MS_PER_DAY);
    await runAt(DEADLINE + 8 * MS_PER_DAY);
    expect((await row()).state).toBe("live");
    expect((await alerts()).filter(({ message }) => message.includes("gameweek 1 "))).toEqual([
      { kind: "weekStuck", message: "LCK 2027 gameweek 1 should be over but isn't final: it waits for KRX v BRO on 2025-01-19. Its auto-subs wait until then." },
    ]);
  });

  test("points wait for the deadline's price move while it can still run", async () => {
    const { t, season, ace, wednesdayEnds, points, runAt, over } = await live({ moved: false });
    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBeNull();
    await t.run((ctx) => ctx.db.insert("priceMoves", { season, gameweek: 1, at: DEADLINE, moved: null }));
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(40);
  });

  test("but not in a split's last stored week with a stage still to load, whose move waits for the next week (#1198)", async () => {
    const { t, season, ace, wednesdayEnds, points, runAt, over } = await live({ moved: false });
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).gt("number", 1)).collect()) await ctx.db.delete(row._id);
    });
    await over("wednesday");
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(40);
  });

  test("a season stored before it held the 3 hours scores nothing and tells an admin to load it again", async () => {
    const { t, season, ace, wednesdayEnds, points, alerts, runAt } = await live();
    await t.run(async (ctx) => {
      const { settings } = (await ctx.db.get(season))!;
      await ctx.db.patch(season, { settings: { ...settings, settled: { fetchEveryHours: 3 } } });
    });
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBeNull();
    expect(await alerts()).toEqual([{ kind: "weekStuck", message: expect.stringContaining("Load its season file again.") }]);
  });

  test("a week that throws is one alert, nothing kept of it, and is tried again until it stores", async () => {
    const { t, ace, wednesdayEnds, row, points, alerts, runAt, over } = await live();
    await over("wednesday");
    // A data fault: squads with no Captain (a pick with no price left is sold at what was paid, #1191).
    const captains = await t.run(async (ctx) => (await ctx.db.query("picks").collect()).filter((pick) => pick.captain));
    await t.run(async (ctx) => {
      for (const { _id } of captains) await ctx.db.patch(_id, { captain: false });
    });
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await row()).toMatchObject({ state: "live" });
    expect((await row()).counted).toBeUndefined();
    expect(await alerts()).toEqual([{ kind: "weekStuck", message: expect.stringContaining("LCK 2027 gameweek 1's points weren't stored, and the job tries again in a few minutes: ") }]);
    await t.run(async (ctx) => {
      for (const { _id } of captains) await ctx.db.patch(_id, { captain: true });
    });
    await runAt(wednesdayEnds + SPEC_FINAL_AFTER_MS);
    expect(await points(ace)).toBe(40);
  });

  test("the sim's weeks are its presses' own: the timer leaves them", async () => {
    const { t, row } = await live();
    vi.stubEnv(SIM_SETTING, "true");
    await t.mutation(internal.admin.clock.startSimClock, { at: DEADLINE });
    await t.action(internal.gameweeks.finishWeek.watchWeeks, {});
    expect((await row()).state).toBe("toCome");
  });
});

describe("the listed series a week still waits for", () => {
  const listed = (teams: (string | null)[], { over = true, gamesWon = 2 } = {}) => ({ teams, startedAt: 0, over, gamesWon });
  const played = (...teams: string[]) => ({ teams, score: [2, 0] });

  test("each stored series is one listed for its pair, either way round: a pair meeting twice needs both", () => {
    const twice = [listed(["T1", "GEN"]), listed(["GEN", "T1"])];
    expect(unplayed(twice, [played("GEN", "T1")])).toEqual([twice[1]]);
    expect(unplayed(twice, [played("GEN", "T1"), played("T1", "GEN")])).toEqual([]);
  });

  test("one listed with a team not known is any stored series left over", () => {
    const unknown = listed([null, "T1"]);
    const known = listed(["HLE", "KT"]);
    expect(unplayed([unknown, known], [played("KT", "HLE")])).toEqual([unknown]);
    expect(unplayed([unknown, known], [played("KT", "HLE"), played("GEN", "T1")])).toEqual([]);
  });

  test("one still going on isn't over, though the file has some of its games", () => {
    const going = listed(["T1", "GEN"], { over: false });
    expect(unplayed([going], [played("T1", "GEN")])).toEqual([going]);
  });

  test("one the page has at 2-1 with only two games stored isn't all in yet", () => {
    const threeGames = listed(["T1", "GEN"], { gamesWon: 3 });
    expect(unplayed([threeGames], [played("T1", "GEN")])).toEqual([threeGames]);
    expect(unplayed([threeGames], [{ teams: ["T1", "GEN"], score: [2, 1] }])).toEqual([]);
  });

  test("one stored level in games isn't all in, though the page has it stopped at 1-1 (#1152)", () => {
    const stoppedLevel = listed(["T1", "GEN"]);
    expect(unplayed([stoppedLevel], [{ teams: ["T1", "GEN"], score: [1, 1] }])).toEqual([stoppedLevel]);
  });

  test("one stored 1-0 in a best of 3 isn't all in, though the page has it stopped at 1 game won (#1194)", () => {
    const halted = { ...listed(["T1", "GEN"], { gamesWon: 1 }), bestOf: 3 };
    expect(unplayed([halted], [{ teams: ["T1", "GEN"], score: [1, 0] }])).toEqual([halted]);
  });
});
