import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork, pendingJobs } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { SIM_SETTING } from "../admin/clock";
import { LEAGUE_PAGE } from "../outbound/schedulePage";
import { LIVE_WINDOWS } from "./fixtures/live.fixture";
import { LYON_GEN, lyonGenToCome, pageOf } from "./fixtures/schedule.fixture";
import type { ScheduledSeries } from "./schedulePage";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";

const { leagueSlug, stopAfterHours } = LCK_2027.settings.live;
/** LYON v Gen.G's scheduled start: 25 Oct 2026, 22:00 UTC. */
const START = Date.UTC(2026, 9, 25, 22);
const STOP_AFTER_MS = stopAfterHours * MS_PER_HOUR;
const [GAME_1, GAME_2, GAME_3] = LYON_GEN.games as [string, string, string];

const series = (over = false, startsAt = START, teams: ScheduledSeries["teams"] = ["T1", "GEN"]): ScheduledSeries => ({
  matchId: LYON_GEN.matchId,
  teams,
  startsAt,
  over,
  games: LYON_GEN.games.map((esportsGameId, i) => ({ esportsGameId, number: i + 1 })),
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START - 2 * MS_PER_HOUR);
  vi.stubGlobal("fetch", noNetwork);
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

const store = (t: Test, ...list: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: list });
/** The clock moved to `at`, and what was booked for then run. */
async function runAt(t: Test, at: number, name: "startSeries" | "stopSeries") {
  vi.setSystemTime(at);
  await t.mutation(internal.feeds.schedule[name], { matchId: LYON_GEN.matchId });
}
const stored = (t: Test) => t.run((ctx) => ctx.db.query("scheduledSeries").collect());
const frames = (t: Test) => t.run((ctx) => ctx.db.query("liveFrames").collect());
const alerts = (t: Test) => t.run((ctx) => ctx.db.query("alerts").collect());
/** When each run of `name` still booked is due. */
const booked = async (t: Test, name: string) => (await pendingJobs(t, name)).map((job) => job.scheduledTime);

describe("reading starts on its own", () => {
  // spec/11-live-points.md:16-19 and 33-36: ids from the schedule; each game read from the series' scheduled start.
  test("its score follows the page to its last win, which comes as the series is over (spec/11, Live)", async () => {
    const t = await loaded();
    const score = async () => (await stored(t)).map(({ wins, bestOf }) => [wins, bestOf]);
    await store(t, { ...series(), bestOf: 3 });
    expect(await score()).toEqual([[undefined, 3]]);
    await runAt(t, START, "startSeries");
    await store(t, { ...series(), wins: [1, 1], bestOf: 3 });
    expect(await score()).toEqual([[[1, 1], 3]]);
    await store(t, { ...series(true), wins: [2, 1], bestOf: 3 });
    expect(await score()).toEqual([[[2, 1], 3]]);
  });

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
    await t.mutation(internal.feeds.live.watchLiveGame, { ...LCK, esportsGameId: GAME_1 });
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
    await t.mutation(internal.feeds.live.watchLiveGame, { ...LCK, esportsGameId: GAME_3 });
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

// #515: Points and Live say who a series to come is against.
describe("a series' two teams", () => {
  const teams = async (t: Test) => (await stored(t)).map((row) => row.teams);

  test("are kept by code, and one settled later is filled in", async () => {
    const t = await loaded();
    await store(t, series(false, START, ["T1", null]));
    expect(await teams(t)).toEqual([["T1", null]]);
    await store(t, series(false, START, ["T1", "GEN"]));
    expect(await teams(t)).toEqual([["T1", "GEN"]]);
    expect(await alerts(t)).toEqual([]);
  });

  test("moved to a new date keep up with the page", async () => {
    const t = await loaded();
    await store(t, series(false, START, ["T1", null]));
    await store(t, series(false, START + MS_PER_HOUR, ["T1", "HLE"]));
    expect(await teams(t)).toEqual([["T1", "HLE"]]);
  });

  test("a code that isn't one of ours is left out, its games still read, and an admin told once", async () => {
    const t = await loaded();
    await store(t, series(false, START, ["LYON", "GEN"]));
    await store(t, series(false, START, ["LYON", "GEN"]));
    expect(await teams(t)).toEqual([[null, "GEN"]]);
    expect((await alerts(t)).map(({ kind, names }) => [kind, names])).toEqual([["unknownTeam", ["LYON"]]]);
    await runAt(t, START, "startSeries");
    expect(await frames(t)).toHaveLength(LYON_GEN.games.length);
  });
});

// spec/12, News: a Not starting flag is set against a series, and ends once it is played (#1093).
test("a Not starting flag moves with its series, a day or an hour on, and another series' stays", async () => {
  const FLAGGED = { competition: LCK.competition, key: "player:Faker", pick: { id: "Faker", teamId: "T1", role: "mid" as const }, line: "Benched", flag: { teams: ["GEN", "T1"], startsAt: START } };
  const NEXT_WEEK = { ...FLAGGED, key: "player:Oner", flag: { ...FLAGGED.flag, startsAt: START + 7 * MS_PER_DAY } };
  const t = await loaded();
  await store(t, series());
  await t.run(async (ctx) => {
    await ctx.db.insert("news", FLAGGED);
    await ctx.db.insert("news", NEXT_WEEK);
  });
  const flags = () => t.run(async (ctx) => (await ctx.db.query("news").collect()).map(({ flag }) => flag!.startsAt));
  await store(t, series(false, START + MS_PER_DAY));
  expect(await flags()).toEqual([START + MS_PER_DAY, NEXT_WEEK.flag.startsAt]);
  await store(t, series(false, START + MS_PER_DAY + MS_PER_HOUR));
  expect(await flags()).toEqual([START + MS_PER_DAY + MS_PER_HOUR, NEXT_WEEK.flag.startsAt]);
  await runAt(t, START + MS_PER_DAY + MS_PER_HOUR + STOP_AFTER_MS, "stopSeries");
  expect((await t.query(api.world.news.newsList, LCK)).map(({ line, flag }) => [line, flag?.startsAt])).toEqual([["Benched", undefined], ["Benched", NEXT_WEEK.flag.startsAt]]);
});

// spec/11, Live: a game is read from its series' scheduled start, until 6 hours after it.
describe("a series postponed after its start", () => {
  const POSTPONED = START + 2 * MS_PER_DAY;
  const everyGamePolling = LYON_GEN.games.map((id) => [id, "polling"]);
  const watched = async (t: Test) => (await frames(t)).map((row) => [row.esportsGameId, row.state]);

  async function started() {
    const t = await loaded();
    await store(t, series());
    await runAt(t, START, "startSeries");
    return t;
  }

  test("is read no more until its new date, and there every game is read", async () => {
    const t = await started();
    vi.setSystemTime(START + 30 * MS_PER_MINUTE);
    await store(t, series(false, POSTPONED));
    expect(await frames(t)).toEqual([]);
    await runAt(t, START + STOP_AFTER_MS, "stopSeries");
    await store(t, series(false, POSTPONED));
    expect(await booked(t, "startSeries")).toEqual([START, POSTPONED]);
    await runAt(t, POSTPONED, "startSeries");
    expect(await watched(t)).toEqual(everyGamePolling);
    expect((await stored(t))[0]!.state).toBe("reading");
    await runAt(t, POSTPONED + STOP_AFTER_MS, "stopSeries");
    expect(await frames(t)).toEqual([]);
  });

  test("is read on its new date when the page gives it only after the series stopped", async () => {
    const t = await started();
    await runAt(t, START + STOP_AFTER_MS, "stopSeries");
    await store(t, series(false, POSTPONED));
    await runAt(t, POSTPONED, "startSeries");
    expect(await watched(t)).toEqual(everyGamePolling);
  });

  test("by 4 hours keeps its played game, and reads the rest past the first date's stop", async () => {
    const t = await started();
    await t.mutation(internal.feeds.live.storeLiveRead, { esportsGameId: GAME_1, window: LIVE_WINDOWS.end });
    vi.setSystemTime(START + MS_PER_HOUR);
    const delayed = START + 4 * MS_PER_HOUR;
    await store(t, series(false, delayed));
    await runAt(t, delayed, "startSeries");
    await runAt(t, START + STOP_AFTER_MS, "stopSeries");
    expect(await watched(t)).toEqual([[GAME_1, "finished"], [GAME_2, "polling"], [GAME_3, "polling"]]);
  });

  test.each([
    ["already past", -MS_PER_MINUTE],
    ["so near that a read is still booked", 30 * MS_PER_SECOND],
  ])("to a time %s carries on as it is, each game read once a minute and no more", async (_when, ahead) => {
    const t = await started();
    const at = START + MS_PER_HOUR;
    vi.setSystemTime(at);
    await store(t, series(false, at + ahead));
    await runAt(t, at + 30 * MS_PER_SECOND, "startSeries");
    expect(await watched(t)).toEqual(everyGamePolling);
    expect(await booked(t, "readLiveGame")).toHaveLength(LYON_GEN.games.length);
  });
});

// spec/11, Live: a game is read from its series' scheduled start until 6 hours after it, however late the page gives that start.
describe("a new start posted late", () => {
  const STOPPED_AT = START + STOP_AFTER_MS;
  const LATE = START + 2 * MS_PER_DAY;
  const FIVE_MINUTES = 5 * MS_PER_MINUTE;

  async function started() {
    const t = await loaded();
    await store(t, series());
    await runAt(t, START, "startSeries");
    return t;
  }
  async function stoppedByHours() {
    const t = await started();
    await runAt(t, STOPPED_AT, "stopSeries");
    return t;
  }

  test.each([
    ["5 minutes ago", LATE - FIVE_MINUTES, LATE],
    ["a minute from now", LATE + MS_PER_MINUTE, LATE + MS_PER_MINUTE],
  ])("a stopped series whose new start is %s is read from then, once a game, until 6 hours after it", async (_when, newStart, readFrom) => {
    const t = await stoppedByHours();
    const bookedBefore = await booked(t, "startSeries");
    vi.setSystemTime(LATE);
    await store(t, series(false, newStart));
    expect(await booked(t, "startSeries")).toEqual([...bookedBefore, readFrom]);
    await runAt(t, readFrom, "startSeries");
    const reads = await booked(t, "readLiveGame");
    await store(t, series(false, newStart));
    expect(await frames(t)).toHaveLength(LYON_GEN.games.length);
    expect(await booked(t, "readLiveGame")).toEqual(reads);
    await runAt(t, newStart + STOP_AFTER_MS - MS_PER_MINUTE, "stopSeries");
    expect(await frames(t)).toHaveLength(LYON_GEN.games.length);
    await runAt(t, newStart + STOP_AFTER_MS, "stopSeries");
    expect(await frames(t)).toEqual([]);
  });

  test("a series only just stopped waits for its last booked reads to end, so no game is read twice a minute", async () => {
    const t = await stoppedByHours();
    vi.setSystemTime(STOPPED_AT + 10 * MS_PER_SECOND);
    await store(t, series(false, STOPPED_AT - MS_PER_HOUR));
    expect((await booked(t, "startSeries")).at(-1)).toBe(STOPPED_AT + 2 * LCK_2027.settings.live.pollSeconds * MS_PER_SECOND);
  });

  test("a new start already past its 6 hours is left alone", async () => {
    const t = await stoppedByHours();
    vi.setSystemTime(LATE + STOP_AFTER_MS);
    await store(t, series(false, LATE));
    expect((await stored(t))[0]).toMatchObject({ state: "stopped", startsAt: START });
  });

  test("a series still being read, moved to a time just gone, is read until 6 hours after that", async () => {
    const t = await started();
    const newStart = START + MS_PER_HOUR;
    vi.setSystemTime(newStart + FIVE_MINUTES);
    await store(t, series(false, newStart));
    expect(await booked(t, "stopSeries")).toEqual([STOPPED_AT, newStart + STOP_AFTER_MS]);
    await runAt(t, STOPPED_AT, "stopSeries");
    expect(await frames(t)).toHaveLength(LYON_GEN.games.length);
    await runAt(t, newStart + STOP_AFTER_MS, "stopSeries");
    expect(await frames(t)).toEqual([]);
  });

  test("a series stopped because it was over stays stopped", async () => {
    const t = await started();
    vi.setSystemTime(START + 2 * MS_PER_HOUR);
    await store(t, series(true));
    await store(t, series(true, START + MS_PER_HOUR));
    await store(t, series(false, START + MS_PER_HOUR));
    expect((await stored(t))[0]!.state).toBe("stopped");
    expect(await frames(t)).toEqual([]);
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

  // #1292: a good read closes the page's alert, so its next outage is told of again.
  test("a page read again closes its alert, so the next outage raises a new one", async () => {
    const t = await loaded();
    const down = () => vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 503 })));
    down();
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(pageOf(lyonGenToCome(leagueSlug)))));
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    down();
    await t.action(internal.outbound.schedulePage.readSchedules, {});
    const [first, second, ...more] = (await alerts(t)).filter(({ kind }) => kind === "feedDown");
    expect(more).toEqual([]);
    expect([first, second].map((alert) => alert!.names)).toEqual([[LEAGUE_PAGE + leagueSlug], [LEAGUE_PAGE + leagueSlug]]);
    expect(first!.closedAt).toBeDefined();
    expect(second!.closedAt).toBeUndefined();
    // The day's one email is the first's: the second is a row only.
    expect(second!.email).toBeUndefined();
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
