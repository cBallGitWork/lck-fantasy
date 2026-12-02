import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { SIM_SETTING } from "../admin/clock";
import { LEAGUE_PAGE } from "../outbound/schedulePage";
import { LIVE_WINDOWS } from "./fixtures/live.fixture";
import { LYON_GEN, lyonGenToCome, pageOf } from "./fixtures/schedule.fixture";
import type { ScheduledSeries } from "./schedulePage";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

const SEASON = { competition: "LCK", year: 2027 };
const { leagueSlug, stopAfterHours } = LCK_2027.settings.live;
/** LYON v Gen.G's scheduled start: 25 Oct 2026, 22:00 UTC. */
const START = Date.UTC(2026, 9, 25, 22);
const STOP_AFTER_MS = stopAfterHours * MS_PER_HOUR;
const [GAME_1, GAME_2, GAME_3] = LYON_GEN.games as [string, string, string];

const series = (over = false, startsAt = START): ScheduledSeries => ({
  matchId: LYON_GEN.matchId,
  startsAt,
  over,
  games: LYON_GEN.games.map((esportsGameId, i) => ({ esportsGameId, number: i + 1 })),
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START - 2 * MS_PER_HOUR);
  vi.stubGlobal("fetch", () => Promise.reject(new Error("No network in tests.")));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function loaded() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  return t;
}
type Test = Awaited<ReturnType<typeof loaded>>;

const store = (t: Test, ...list: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...SEASON, series: list });
/** The clock moved to `at`, and what was booked for then run. */
async function runAt(t: Test, at: number, name: "startSeries" | "stopSeries") {
  vi.setSystemTime(at);
  await t.mutation(internal.feeds.schedule[name], { matchId: LYON_GEN.matchId });
}
const stored = (t: Test) => t.run((ctx) => ctx.db.query("scheduledSeries").collect());
const frames = (t: Test) => t.run((ctx) => ctx.db.query("liveFrames").collect());
const alerts = (t: Test) => t.run((ctx) => ctx.db.query("alerts").collect());
async function booked(t: Test, name: string) {
  const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  return jobs.filter((job) => job.name.includes(name) && job.state.kind === "pending").map((job) => job.scheduledTime);
}

describe("reading starts on its own", () => {
  // spec/11-live-points.md:16-19 and 33-36: ids from the schedule; each game read from the series' scheduled start.
  test("a series to come is stored and booked for its start; there every game starts being read", async () => {
    const t = await loaded();
    await store(t, series());
    expect((await stored(t)).map((row) => row.state)).toEqual(["toCome"]);
    expect(await booked(t, "startSeries")).toEqual([START]);
    expect(await booked(t, "stopSeries")).toEqual([START + STOP_AFTER_MS]);
    expect(await frames(t)).toEqual([]);

    await runAt(t, START - MS_PER_MINUTE, "startSeries");
    expect(await frames(t)).toEqual([]);
    await runAt(t, START, "startSeries");
    expect((await frames(t)).map((row) => [row.esportsGameId, row.state])).toEqual(LYON_GEN.games.map((id) => [id, "polling"]));
    expect(await booked(t, "readLiveGame")).toHaveLength(3);
    expect((await stored(t))[0]!.state).toBe("reading");
  });

  test("a series already over, or past its hours, is never stored", async () => {
    const t = await loaded();
    vi.setSystemTime(START + STOP_AFTER_MS);
    await store(t, series(true, START + 2 * STOP_AFTER_MS), series(false));
    expect(await stored(t)).toEqual([]);
  });

  test("a game an admin already pasted in is left as it is", async () => {
    const t = await loaded();
    await t.mutation(internal.feeds.live.watchLiveGame, { ...SEASON, esportsGameId: GAME_1 });
    await t.mutation(internal.feeds.live.storeLiveRead, { esportsGameId: GAME_1, window: LIVE_WINDOWS.end });
    await store(t, series());
    await runAt(t, START, "startSeries");
    expect((await frames(t)).map((row) => [row.esportsGameId, row.state])).toEqual([
      [GAME_1, "finished"],
      [GAME_2, "polling"],
      [GAME_3, "polling"],
    ]);
  });

  test("a game an admin pasted in, still with no reading, carries on when its series stops", async () => {
    const t = await loaded();
    await t.mutation(internal.feeds.live.watchLiveGame, { ...SEASON, esportsGameId: GAME_3 });
    await store(t, series());
    await runAt(t, START, "startSeries");
    await store(t, series(true));
    expect((await frames(t)).map((row) => row.esportsGameId)).toEqual([GAME_3]);
  });

  test("a series moved before it starts is booked again, and the old booking does nothing", async () => {
    const t = await loaded();
    await store(t, series());
    await store(t, series(false, START + MS_PER_HOUR));
    expect((await stored(t))[0]!.startsAt).toBe(START + MS_PER_HOUR);
    await runAt(t, START, "startSeries");
    expect(await frames(t)).toEqual([]);
    await runAt(t, START + MS_PER_HOUR, "startSeries");
    expect(await frames(t)).toHaveLength(3);
  });
});

describe("a game that never starts stops being read", () => {
  // Craig, 2 Dec 2026 (#34): once its series is over on the schedule page; no alert.
  test("once the page says the series is over, its unstarted games are read no more; a started one carries on", async () => {
    const t = await loaded();
    await store(t, series());
    await runAt(t, START, "startSeries");
    await t.mutation(internal.feeds.live.storeLiveRead, { esportsGameId: GAME_1, window: LIVE_WINDOWS.start });
    await store(t, series(true));
    expect((await frames(t)).map((row) => row.esportsGameId)).toEqual([GAME_1]);
    expect((await stored(t))[0]!.state).toBe("stopped");
    expect(await alerts(t)).toEqual([]);
    await store(t, series(false));
    expect((await stored(t))[0]!.state).toBe("stopped");
  });

  // Craig, 2 Dec 2026 (#34): or 6 hours after the scheduled start, the 6 hours as data.
  test("a series not over by its season's stopAfterHours stops then, with no alert", async () => {
    const t = await loaded();
    await store(t, series());
    await runAt(t, START, "startSeries");
    await runAt(t, START + STOP_AFTER_MS - MS_PER_MINUTE, "stopSeries");
    expect(await frames(t)).toHaveLength(3);
    await runAt(t, START + STOP_AFTER_MS, "stopSeries");
    expect(await frames(t)).toEqual([]);
    expect(await alerts(t)).toEqual([]);
    await runAt(t, START + STOP_AFTER_MS, "startSeries");
    expect(await frames(t)).toEqual([]);
  });
});

describe("reading the league page", () => {
  test("each competition's latest season's page is fetched and its series stored", async () => {
    const t = await loaded();
    const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(new Response(pageOf(lyonGenToCome(leagueSlug)))));
    vi.stubGlobal("fetch", fetch);
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    expect(fetch.mock.calls.map(([page]) => page)).toEqual([LEAGUE_PAGE + leagueSlug]);
    expect((await stored(t)).map((row) => row.games.map((game) => game.esportsGameId))).toEqual([LYON_GEN.games]);
  });

  test("a page that can't be read tells an admin once while the alert is open", async () => {
    const t = await loaded();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 503 })));
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    const [alert, ...more] = await alerts(t);
    expect(more).toEqual([]);
    expect(alert).toMatchObject({ kind: "feedDown", names: [LEAGUE_PAGE + leagueSlug] });
    expect(alert!.message).toContain("The LCK schedule page couldn't be read (the page answered 503)");
  });

  test("the sim reads no page", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = await loaded();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    expect(fetch).not.toHaveBeenCalled();
  });
});
