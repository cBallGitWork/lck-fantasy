import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { QueryCtx } from "../_generated/server";
import { gameByOeId } from "../feeds/load";
import schema from "../schema";
import { modules } from "../test.setup";
import { asAdmin } from "./access.setup";
import { SIM_SETTING } from "./clock";
import { leaguepediaGameKey, v5Extras } from "../feeds/leaguepedia";
import { oeGames } from "../feeds/oraclesElixir";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { simLoadSteps } from "./simLoad";
import { REMADE_ID } from "./simTrouble";
import { testManagerNumber } from "./testManagerRoll";
import { LIMITLESS } from "../world/season.fixture";
import { isFinalSeries } from "../world/series";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";

// The 2026 sim played whole on its snapshot. The Sim page's presses on a made-up season are sim.test.ts.

const sim = api.admin.sim;

/** The 2026 sim's first gameweek of Split 2, and more runs than `convex-test`'s 100 a wait: a season's. */
const SPLIT_TWO_STARTS = LCK_2026_SIM.gameweeks.find((gameweek) => gameweek.split === 2)!.number;
const MAX_RUNS = 100_000;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** Every stored player's stats but game `oeId`'s. */
async function statsBut(ctx: QueryCtx, oeId: string) {
  const left = await gameByOeId(ctx, oeId);
  return (await ctx.db.query("gameStats").collect()).filter((row) => row.game !== left?._id);
}

/** A press from the sim's moment as the page shows it now. */
async function press(t: ReturnType<typeof convexTest>) {
  const clock = await t.run((ctx) => ctx.db.query("simClock").unique());
  return { competition: SIM_PLAN.league, at: clock!.now };
}

/** Each test manager's season, by his number, never a Convex id: his team, points a gameweek, total and Overall finish. */
async function finalResults(ctx: QueryCtx) {
  const finishes = await ctx.db.query("seasonFinishes").collect();
  const points = await ctx.db.query("entryGameweeks").collect();
  const managers = await Promise.all(
    (await ctx.db.query("entries").collect()).map(async (entry) => {
      const weeks = points.filter((row) => row.entry === entry._id).sort((a, b) => a.gameweek - b.gameweek).map((row) => row.points);
      const finish = finishes.find((row) => row.entry === entry._id);
      return {
        manager: testManagerNumber((await ctx.db.get(entry.manager))!.account),
        team: entry.teamName,
        weeks,
        total: weeks.reduce((a, b) => a + b, 0),
        overall: finish === undefined ? null : { rank: finish.rank, tier: finish.tier.division === null ? finish.tier.tier : `${finish.tier.tier} ${finish.tier.division}` },
      };
    }),
  );
  return managers.sort((a, b) => a.manager - b.manager);
}

describe("the 2026 sim on its snapshot (#577)", () => {
  const simGames = oeGames(simRows(SIM_PLAN, OE_2026_ROWS), SIM_PLAN.league);

  test("the snapshot holds Leaguepedia's page for every game in Oracle's Elixir's rows (DA-090)", () => {
    const keys = oeGames(OE_2026_ROWS, SIM_PLAN.league).map((game) => leaguepediaGameKey(game.gameId));
    expect([...leaguepedia2026Pages().keys()].sort()).toEqual(keys.sort());
  });

  test("the load refuses a snapshot missing a game's Leaguepedia page", () => {
    const pages = new Map(leaguepedia2026Pages());
    const missing = leaguepediaGameKey(simGames[0]!.gameId);
    pages.delete(missing);
    expect(() => simLoadSteps(OE_2026_ROWS, pages)).toThrow(`No Leaguepedia page ${missing} in the snapshot.`);
  });

  test("Play to end makes every series and gameweek final, its solo kills and steals scored, and its test managers checked (DA-075, DA-617, #401)", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const t = convexTest(schema, modules);
      for (const step of simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
      await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: 10 }] });
      // The keys wait for the test managers' private leagues.
      await t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);
      await asAdmin(t).mutation(sim.playToEnd, await press(t));
      await t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);

      const { now, series, stats, gameweeks, points, figures, checks, transfers, buffPlays, splitTwoTeams, limitlessWeeks, playedWeeks, alerts, unthrown } = await t.run(async (ctx) => ({
        now: (await ctx.db.query("simClock").unique())!.now,
        series: await ctx.db.query("series").collect(),
        // A game in a series: the feed trouble's remade game has no Leaguepedia page.
        stats: await statsBut(ctx, `${SIM_PLAN.feedTrouble.remade.game}${REMADE_ID}`),
        gameweeks: await ctx.db.query("gameweeks").collect(),
        points: await ctx.db.query("entryGameweeks").collect(),
        figures: await ctx.db.query("weekFigures").collect(),
        transfers: await ctx.db.query("transfers").collect(),
        buffPlays: await ctx.db.query("buffPlays").collect(),
        // Each manager's Split 2 team, saved for its first gameweek.
        splitTwoTeams: new Set((await ctx.db.query("picks").collect()).filter((row) => row.gameweek === SPLIT_TWO_STARTS).map((row) => row.entry)).size,
        limitlessWeeks: (await ctx.db.query("limitlessPicks").collect()).filter((row) => row.slot === "coach").map((row) => `${row.entry} ${row.gameweek}`),
        playedWeeks: (await ctx.db.query("testManagerWeeks").collect()).map((row) => row.gameweek),
        alerts: (await ctx.db.query("alerts").collect()).map(({ kind, names }) => ({ kind, names })),
        checks: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name === "admin/seasonCheck:checkGameweek"),
        unthrown: (await ctx.db.query("simTroubles").collect()).filter((one) => one.at !== undefined && one.thrown !== true).map((one) => one.label),
      }));
      expect(series.length).toBe(simGames.filter((g) => g.gameNumber === 1).length);
      expect(series.filter((s) => !isFinalSeries({ ...s, listed: null }, LCK_2026_SIM.settings.settled, now)).map((s) => s.waiting)).toEqual([]);

      // So is every gameweek, by the presses alone, and each manager's row in it (#758).
      expect(gameweeks.filter((gameweek) => gameweek.state !== "final").map((gameweek) => gameweek.number)).toEqual([]);
      expect(points.every((row) => row.state === "final")).toBe(true);

      // And its figures are its managers' stored points', averaged and topped.
      const ofWeek = (gameweek: number) => points.filter((row) => row.gameweek === gameweek).map((row) => row.points);
      expect(figures.map(({ gameweek, managers, average, highest }) => ({ gameweek, managers, average, highest: highest?.points }))).toEqual(
        gameweeks.map(({ number }) => ({ gameweek: number, managers: 10, average: Math.floor(ofWeek(number).reduce((a, b) => a + b, 0) / 10), highest: Math.max(...ofWeek(number)) })),
      );

      // Every player's solo kills and steals are the pages', not 0.
      const fromPages = (field: "soloKills" | "steals") =>
        simGames.reduce((sum, { gameId }) => sum + [...v5Extras(leaguepedia2026Pages().get(leaguepediaGameKey(gameId))).values()].reduce((s, e) => s + e[field], 0), 0);
      expect(stats.every((row) => row.soloKills !== undefined && row.steals !== undefined)).toBe(true);
      for (const field of ["soloKills", "steals"] as const) {
        expect(fromPages(field)).toBeGreaterThan(0);
        expect(stats.reduce((sum, row) => sum + row[field]!, 0)).toBe(fromPages(field));
      }

      // Two alerts the season through, each a game that scores for nobody (spec/11, Live): the feed trouble's
      // remade game (simTrouble.ts), and DK v Gen.G on 1 August 2026's game 2, with no game 1 (#768). Play to
      // end replays nothing, so no feed drops. No test manager was refused, and no point differs.
      expect(alerts).toEqual([
        { kind: "unplacedGame", names: [`${SIM_PLAN.feedTrouble.remade.game}${REMADE_ID}`] },
        { kind: "unplacedGame", names: ["LOLTMNT02_444730"] },
      ]);

      // Test managers play every week on the way (#768): transfers past gameweek 1, some with hits, buffs in
      // both splits, and a Split 2 team each. A week is in `playedWeeks` only if made before its deadline.
      expect(new Set(transfers.map((row) => row.gameweek)).size).toBeGreaterThan(gameweeks.length / 2);
      expect(points.some((row) => row.hitPoints > 0)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek > 1 && play.gameweek < SPLIT_TWO_STARTS)).toBe(true);
      expect(buffPlays.some((play) => play.gameweek >= SPLIT_TWO_STARTS)).toBe(true);
      expect(splitTwoTeams).toBe(10);
      // Limitless in both splits, each with a squad of its own that week and transfers that moved no money.
      const limitless = buffPlays.filter((play) => play.buff === LIMITLESS.name);
      expect(limitless.some((play) => play.gameweek < SPLIT_TWO_STARTS) && limitless.some((play) => play.gameweek >= SPLIT_TWO_STARTS)).toBe(true);
      expect(limitlessWeeks.sort()).toEqual(limitless.map((play) => `${play.entry} ${play.gameweek}`).sort());
      expect(new Set(transfers.filter((row) => row.limitless).map((row) => `${row.entry} ${row.gameweek}`))).toEqual(new Set(limitlessWeeks));
      expect(playedWeeks).toEqual(gameweeks.map((gameweek) => gameweek.number).filter((number) => number > 1));
      // Play to end throws the feed trouble too, a player move waiting for its step's price moves (simTrouble.ts).
      expect(unthrown).toEqual([]);

      // Each gameweek's stored points are checked against the backtest's, with no mismatch, and the
      // report runs on the sim's season (spec/10, The road to launch, step 1).
      expect(points).toHaveLength(10 * gameweeks.length);
      expect(points.some((row) => row.points > 0)).toBe(true);
      expect(checks.every((job) => job.state.kind === "success")).toBe(true);
      expect(new Set(checks.map((job) => (job.args[0] as { gameweek: number }).gameweek)).size).toBe(gameweeks.length);
      const report = await asAdmin(t).query(api.admin.seasonReport.seasonReport, { competition: SIM_PLAN.league });
      expect(report).toMatchObject({ season: `${SIM_PLAN.league} ${SIM_PLAN.year}`, mismatches: 0, openAlerts: { pointsMismatch: 0 } });
      expect(report.prices.roles.every((role) => role.start !== null && role.end !== null)).toBe(true);

      // The replayed season is kept as a test (spec/15, Tests): each test manager's points a week and his
      // final Overall rank and tier, by manager number. A change that moves them fails until checked.
      await expect(`${JSON.stringify(await t.run(finalResults), null, 2)}\n`).toMatchFileSnapshot("../../tests/support/sim2026-final.json");
    } finally {
      vi.useRealTimers();
    }
  }, 600_000);
});
