// The feed trouble a sim run throws (spec/15, Feed trouble): the plan's games are the snapshot's, and five weeks
// of Next day on 2026's own games, with every trouble thrown, end with points and ranks right.
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { sum } from "../../shared/sum";
import { OE_2026_ROWS } from "../../tests/support/oe2026";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { rowStart } from "../feeds/oraclesElixir";
import { DROPPED } from "../feeds/replay";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { asAdmin } from "./access.setup";
import { SIM_SETTING } from "./clock";
import { simLoadSteps } from "./simLoad";
import { REMADE_ID, withTrouble } from "./simTrouble";
import { MS_PER_DAY } from "../../shared/time";

const PLAN = SIM_PLAN.feedTrouble;
const deadlineOf = (number: number) => Date.parse(LCK_2026_SIM.gameweeks.find((gameweek) => gameweek.number === number)!.deadline);
/** The gameweek a moment is in. */
const weekOf = (at: number) => LCK_2026_SIM.gameweeks.filter((gameweek) => Date.parse(gameweek.deadline) <= at).at(-1)!.number;
const startOf = (game: string) => rowStart(OE_2026_ROWS.find((row) => row.gameid === game)!);
/** The weeks the run plays: each trouble falls in them. */
const LAST_WEEK = 5;
const MANAGERS = 6;
/** KT v DK's game 3, after the game 2 whose feed drops. */
const NEXT_AFTER_DROP = "LOLTMNT01_366284";
const EMAIL_JOB = "outbound/email:emailAdminAlert";
/** The test managers' runs are more than `convex-test`'s 100 a wait. */
const MAX_RUNS = 100_000;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("the sim's feed trouble plan (spec/15, Feed trouble)", () => {
  const played = simRows(SIM_PLAN, OE_2026_ROWS);
  const sent = withTrouble(PLAN, played, leaguepedia2026Pages());
  const labels = sent.troubles.map((one) => one.label.split(" ")[0]);

  test("throws every trouble spec/15 lists at the 2026 snapshot", () => {
    expect(labels.sort()).toEqual(["corrected", "feedDrop", "lateStats", "moved", "playerMoves"]);
    expect(sent.rows.filter((row) => row.gameid === `${PLAN.remade.game}${REMADE_ID}`)).toHaveLength(12);
  });

  test("the wrong assists score differently from the true ones, and are corrected inside their week", () => {
    const { per, max } = LCK_2026_SIM.settings.scoring.player.assists;
    const points = (assists: number) => Math.min(Math.floor(assists / per), max);
    const right = played.find((row) => row.gameid === PLAN.corrected.game && row.playername === PLAN.corrected.player)!;
    expect(points(PLAN.corrected.assists)).not.toBe(points(Number(right.assists)));
    const week = weekOf(startOf(PLAN.corrected.game));
    expect(Date.parse(PLAN.corrected.at)).toBeGreaterThan(startOf(PLAN.corrected.game));
    expect(Date.parse(PLAN.corrected.at)).toBeLessThan(deadlineOf(week + 1));
  });

  test("the late page lands after its game, inside its week", () => {
    const week = weekOf(startOf(PLAN.lateStats.game));
    expect(Date.parse(PLAN.lateStats.at)).toBeGreaterThan(startOf(PLAN.lateStats.game));
    expect(Date.parse(PLAN.lateStats.at)).toBeLessThan(deadlineOf(week + 1));
    expect(sent.pages.has(leaguepediaGameKey(PLAN.lateStats.game))).toBe(false);
  });

  test("the moved series is moved before it is played, into the next week's Monday, as spec/10's example", () => {
    const start = startOf(PLAN.moved.game);
    const moved = sent.troubles.find((one) => one.label.startsWith("moved"))!;
    expect(Date.parse(PLAN.moved.at)).toBeLessThan(start);
    expect(new Set(moved.rows!.map((row) => row.gameid))).toEqual(new Set(["LOLTMNT01_368165", "LOLTMNT01_367338"]));
    const to = rowStart(moved.rows![0]!);
    expect(to).toBe(start + PLAN.moved.days * MS_PER_DAY);
    expect(weekOf(to)).toBe(weekOf(start) + 1);
    expect(new Date(to).getUTCDay()).toBe(1);
  });

  test("the remade game ends before its replay starts, after the day's last game before it", () => {
    const copy = sent.rows.find((row) => row.gameid === `${PLAN.remade.game}${REMADE_ID}`)!;
    const start = startOf(PLAN.remade.game);
    const ends = rowStart(copy) + Number(copy.gamelength) * 1000;
    expect(ends).toBeLessThan(start);
    const before = played.filter((row) => rowStart(row) < start).map(rowStart);
    expect(Math.max(...before)).toBeLessThan(start - MS_PER_DAY / 2);
  });
});

test("five weeks of Next day with every trouble thrown: each lands, and points and ranks come out right", async () => {
  vi.stubEnv(SIM_SETTING, "true");
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const t = convexTest(schema, modules);
  const rows = OE_2026_ROWS.filter((row) => rowStart(row) < deadlineOf(LAST_WEEK + 1));
  for (const step of simLoadSteps(rows, leaguepedia2026Pages())) await t.mutation(step.fn, step.args);
  const finish = () => t.finishAllScheduledFunctions(vi.runAllTimers, MAX_RUNS);
  await t.mutation(internal.admin.testManagerStore.addTestManagers, { year: SIM_PLAN.year, groups: [{ competitions: [SIM_PLAN.league], managers: MANAGERS }] });
  await finish();
  for (;;) {
    const at = await t.run(async (ctx) => (await ctx.db.query("simClock").unique())!.now);
    const played = await asAdmin(t).mutation(api.admin.sim.nextDay, { competition: SIM_PLAN.league, at });
    await finish();
    if (!("to" in played) || played.to === null) break;
  }

  const world = await t.run(async (ctx) => {
    const game = (oeId: string) => ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();
    const corrected = (await game(PLAN.corrected.game))!;
    const moved = (await game(PLAN.moved.game))!;
    const correctedPlayer = (await ctx.db.query("players").collect()).find((player) => player.handle === PLAN.corrected.player);
    return {
      troubles: await ctx.db.query("simTroubles").collect(),
      alerts: (await ctx.db.query("alerts").collect()).map(({ kind, names, message }) => ({ kind, names, message })),
      // An alert's email fails with no key set, as in every test.
      failed: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.state.kind !== "success" && job.name !== EMAIL_JOB).map((job) => job.name),
      gameweeks: await ctx.db.query("gameweeks").collect(),
      points: await ctx.db.query("entryGameweeks").collect(),
      overall: (await ctx.db.query("leagues").collect()).find((league) => league.kind === "overall")!._id,
      assists: (await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", corrected._id)).collect()).map((row) => row.player === correctedPlayer?._id && row.assists),
      late: (await game(PLAN.lateStats.game))!,
      lateSeries: await ctx.db.get((await game(PLAN.lateStats.game))!.series!),
      moved,
      movedSeries: (await ctx.db.get(moved.series!))!,
      remade: await game(`${PLAN.remade.game}${REMADE_ID}`),
      replays: Object.fromEntries((await ctx.db.query("liveFrames").collect()).map((row) => [row.esportsGameId, row.state])),
      prices: (await ctx.db.query("prices").collect()).filter((row) => PLAN.playerMoves.moves.some((move) => move.handle === row.handle)),
    };
  });

  // Every trouble with a moment was thrown; the moves waited for no price move once their day came.
  expect(world.troubles.filter((one) => one.at !== undefined && one.thrown !== true).map((one) => one.label)).toEqual([]);
  expect(world.failed).toEqual([]);

  // Stats wrong, then corrected: his true assists stand.
  const smash = OE_2026_ROWS.find((row) => row.gameid === PLAN.corrected.game && row.playername === PLAN.corrected.player)!;
  expect(world.assists.filter((one) => one !== false)).toEqual([Number(smash.assists)]);
  // Stats late: the page landed, and the series settled with it.
  expect(world.late.matchDataKey).toBe(leaguepediaGameKey(PLAN.lateStats.game));
  expect(world.lateSeries).toMatchObject({ settledStatsIn: true, waiting: [] });
  // Moved: played 9 days on, counted in the week after its own.
  expect(world.moved.startedAt).toBe(startOf(PLAN.moved.game) + PLAN.moved.days * MS_PER_DAY);
  const movedWeek = world.gameweeks.find((gameweek) => gameweek.number === weekOf(startOf(PLAN.moved.game)) + 1)!;
  expect(movedWeek.counted!.map((one) => one.series)).toContain(world.movedSeries._id);
  // Remade: played, in no series, so it scores for nobody.
  expect(world.remade).not.toBeNull();
  expect(world.remade!.series).toBeUndefined();
  expect(world.replays[`${PLAN.remade.game}${REMADE_ID}`]).toBe("finished");
  // The feed dropped halfway through one game and came back for the series' next.
  expect(world.replays[PLAN.feedDrop.game]).toBe("down");
  expect(world.replays[NEXT_AFTER_DROP]).toBe("finished");
  // Each moved player is on his new team from a gameweek after the move.
  for (const { handle, team } of PLAN.playerMoves.moves) {
    const his = world.prices.filter((row) => row.handle === handle).sort((a, b) => a.fromGameweek - b.fromGameweek);
    expect(his.at(-1)).toMatchObject({ team, setBy: "admin" });
    expect(his.at(-1)!.fromGameweek).toBeGreaterThan(weekOf(Date.parse(PLAN.playerMoves.at)));
  }

  // The alerts are the trouble's own: the remade game in no series, and the dropped feed. No point differs.
  expect(world.alerts.map(({ kind, names }) => ({ kind, names })).sort((a, b) => a.kind.localeCompare(b.kind))).toEqual([
    { kind: "feedDown", names: [PLAN.feedDrop.game] },
    { kind: "unplacedGame", names: [`${PLAN.remade.game}${REMADE_ID}`] },
  ]);
  expect(world.alerts.find((alert) => alert.kind === "feedDown")!.message).toContain(DROPPED);

  // Every week is final, each manager scored once in it, and Overall's ranks run on the weeks' sums.
  expect(world.gameweeks.filter((gameweek) => gameweek.number <= LAST_WEEK && gameweek.state !== "final").map((gameweek) => gameweek.number)).toEqual([]);
  for (let gameweek = 1; gameweek <= LAST_WEEK; gameweek++) expect(world.points.filter((row) => row.gameweek === gameweek)).toHaveLength(MANAGERS);
  const table = (await t.query(api.leagues.tablePage.leagueTablePage, { competition: SIM_PLAN.league, year: SIM_PLAN.year, league: world.overall, page: 1 }))!;
  const ranked = table.runs.flat();
  expect(ranked).toHaveLength(MANAGERS);
  for (const { entry, total } of ranked) expect(total).toBe(sum(world.points.filter((row) => row.entry === entry).map((row) => row.points)));
  const totals = ranked.map((row) => row.total);
  expect(totals).toEqual([...totals].sort((a, b) => b - a));
}, 600_000);
