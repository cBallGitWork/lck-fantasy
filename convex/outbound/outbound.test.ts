import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { ALERT_SUBJECT } from "../admin/alerts";
import { KIIN, LIVE_WINDOWS } from "../feeds/fixtures/live.fixture";
import { livePlayerStats, type FeedFrame } from "../feeds/liveWindow";
import schema from "../schema";
import { modules, pendingJobs } from "../test.setup";
import { ALERT_EMAIL_TRIES, EMAIL_SETTINGS } from "./email";
import { emailSettings } from "./email.setup";
import { HEALTHCHECKS_SETTING, JOB_CHECKS, watchedJob } from "./healthchecks";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const EMAIL = { subject: ALERT_SUBJECT, text: "Live game 1: the feed is down." };

/** A service that never answers, and time limits that run out at once: a fetch with no limit hangs. */
function hungFetch() {
  vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort(new Error("timed out")));
  vi.stubGlobal("fetch", (_url: string, init?: RequestInit) =>
    init?.signal?.aborted ? Promise.reject(init.signal.reason as Error) : new Promise(() => {}),
  );
}

/** The arguments of each run of `name` still booked. */
const booked = async (t: ReturnType<typeof convexTest>, name: string) => (await pendingJobs(t, name)).map((job) => job.args[0] as unknown);

/** A stored alert whose email is booked, and its id. */
async function alerted() {
  const t = convexTest(schema, modules);
  const alert = await t.run((ctx) =>
    ctx.db.insert("alerts", { at: Date.now(), matchDayEnd: Date.now(), region: "Korea", kind: "feedDown", message: EMAIL.text, names: ["1"], email: "pending" }),
  );
  return { t, alert };
}

test("an admin email goes to Resend with the deployment's key and addresses", async () => {
  emailSettings();
  const fetch = vi.fn(() => Promise.resolve(new Response("{}")));
  vi.stubGlobal("fetch", fetch);
  const { t, alert } = await alerted();
  await t.action(internal.outbound.email.emailAdminAlert, { alert, attempt: 1 });
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://api.resend.com/emails");
  expect(new Headers(init.headers).get("Authorization")).toBe("Bearer re_test");
  expect(JSON.parse(init.body as string)).toEqual({ from: "flol@example.com", to: "admin@example.com", ...EMAIL });
  expect((await t.run((ctx) => ctx.db.get(alert)))?.email).toBe("sent");
});

test("an email with no key set, or one Resend refuses, fails loudly on its last try", async () => {
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("bad key", { status: 401 })));
  const { t, alert } = await alerted();
  const last = { alert, attempt: ALERT_EMAIL_TRIES };
  await expect(t.action(internal.outbound.email.emailAdminAlert, last)).rejects.toThrow(`The deployment setting ${EMAIL_SETTINGS.key} isn't set`);
  emailSettings();
  await expect(t.action(internal.outbound.email.emailAdminAlert, last)).rejects.toThrow("Resend refused the email (401): bad key");
  expect((await t.run((ctx) => ctx.db.get(alert)))?.email).toBe("failed");
});

// spec/11, Live: a failed email is retried, and a region's match day emails at most once.
test("an email Resend never answers is a failed try, and the next is booked", async () => {
  emailSettings();
  hungFetch();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { t, alert } = await alerted();
  await t.action(internal.outbound.email.emailAdminAlert, { alert, attempt: 1 });
  expect(await booked(t, "emailAdminAlert")).toEqual([{ alert, attempt: 2 }]);
  expect(log).toHaveBeenCalledWith(expect.stringContaining("timed out"));
});

test("every try of an alert's email carries the alert's own key, so Resend sends it once", async () => {
  emailSettings();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValueOnce(new Error("the answer was lost")).mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", fetch);
  const { t, alert } = await alerted();
  await t.action(internal.outbound.email.emailAdminAlert, { alert, attempt: 1 });
  await t.action(internal.outbound.email.emailAdminAlert, { alert, attempt: 2 });
  expect(fetch.mock.calls.map(([, init]) => new Headers(init?.headers).get("Idempotency-Key"))).toEqual([alert, alert]);
});

/** A game whose feed is being read, with no reading yet. */
async function gameBeingRead() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  const game = LIVE_WINDOWS.start.esportsGameId;
  await t.run(async (ctx) => {
    const season = (await ctx.db.query("seasons").first())!;
    await ctx.db.insert("liveFrames", { esportsGameId: game, season: season._id, state: "polling", since: Date.now(), readAt: null, reading: null });
  });
  const frames = () => t.run(async (ctx) => (await ctx.db.query("liveFrames").first())!);
  return { t, game, frames };
}

test("a read of the feed hands its window, or what went wrong, to be stored", async () => {
  const { t, game, frames } = await gameBeingRead();
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 404 })));
  await t.action(internal.outbound.liveFeed.readLiveGame, { esportsGameId: game });
  expect((await frames()).lastError).toBe("the feed answered 404");

  vi.stubGlobal("fetch", () => Promise.resolve(new Response(JSON.stringify(LIVE_WINDOWS.start))));
  await t.action(internal.outbound.liveFeed.readLiveGame, { esportsGameId: game });
  expect((await frames()).reading?.gameId).toBe(game);
});

/** Riot's feed for a made-up game from `began`, a frame every 2 seconds, keeping the real one's rules: the
 *  first window with no time, whole 10 seconds only, and a 400 until 20 seconds after a window ends.
 *  `frameOf` changes the frame that many seconds in; `fails` answers 500 to a window's start. */
function fakeFeed(began: number, frameOf: (frame: FeedFrame, seconds: number) => void, fails: (at: number) => boolean = () => false) {
  const { start } = LIVE_WINDOWS;
  return (url: string) => {
    const asked = new URL(url).searchParams.get("startingTime");
    const from = asked === null ? began : Date.parse(asked);
    if (from % 10_000 !== 0 || from + 30_000 > Date.now()) return Promise.resolve(new Response("bad time", { status: 400 }));
    if (fails(from)) return Promise.resolve(new Response("", { status: 500 }));
    if (from < began) return Promise.resolve(new Response(null, { status: 204 }));
    const frames = [0, 2, 4, 6, 8].map((second) => {
      const frame = structuredClone(start.frames[0]!);
      frame.rfc460Timestamp = new Date(from + second * 1000).toISOString();
      frameOf(frame, (from - began) / 1000 + second);
      return frame;
    });
    return Promise.resolve(new Response(JSON.stringify({ ...start, frames })));
  };
}

const BEGAN = Date.UTC(2027, 0, 15, 16, 0);
/** Kiin's quadra, 8 seconds between kills, all between two once-a-minute reads; his gold is the game's seconds. */
const QUADRA_AT = [610, 618, 626, 634];
const kiinsGame = (frame: FeedFrame, seconds: number) => {
  for (const team of [frame.blueTeam, frame.redTeam]) {
    team.totalGold = 5000;
    for (const player of team.participants) player.totalGold = 500;
  }
  const kiin = frame.redTeam.participants.find((p) => p.participantId === KIIN)!;
  kiin.totalGold = 500 + seconds;
  kiin.kills = QUADRA_AT.filter((at) => at <= seconds).length;
};

/** Reads the game at each of `minutes` in, once a minute as the real site does, and gives Kiin's live line. */
async function kiinAfter(minutes: readonly number[], feed: ReturnType<typeof fakeFeed>) {
  const { t, game, frames } = await gameBeingRead();
  vi.stubGlobal("fetch", feed);
  for (const minute of minutes) {
    vi.setSystemTime(BEGAN + minute * 60_000 + 7_000);
    await t.action(internal.outbound.liveFeed.readLiveGame, { esportsGameId: game });
  }
  const reading = (await frames()).reading!;
  return { stats: livePlayerStats(reading, KIIN), startedAt: reading.startedAt, lastFrameAt: reading.lastFrameAt };
}
const minutesTo = (last: number) => Array.from({ length: last }, (_, i) => i + 1);

describe("a real game read once a minute", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BEGAN);
  });
  afterEach(() => vi.useRealTimers());

  // spec/11, Live: the feed gives 10 seconds a call, so a read asks for each window since the last.
  test("finds a quadra between two reads, and the gold lead at 15:00 exactly", async () => {
    const { stats, startedAt } = await kiinAfter(minutesTo(17), fakeFeed(BEGAN, kiinsGame));
    expect(startedAt).toBe(BEGAN);
    expect(stats).toMatchObject({ kills: 4, biggestMultikill: 4, firstBlood: true, goldLeadAt: 900 });
  });

  test("a window that fails is asked for again, so no kill is lost", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = BEGAN + 620_000;
    const feed = fakeFeed(BEGAN, kiinsGame, (from) => from === failing && Date.now() < BEGAN + 12 * 60_000);
    const stuck = await kiinAfter(minutesTo(11), feed);
    expect(stuck.lastFrameAt).toBe(failing - 2_000);
    vi.setSystemTime(BEGAN);
    expect((await kiinAfter(minutesTo(12), feed)).stats).toMatchObject({ kills: 4, biggestMultikill: 4 });
  });

  test("after a long gap it reads the newest five minutes, and carries on", async () => {
    const calls = vi.fn(fakeFeed(BEGAN, kiinsGame));
    const { lastFrameAt, stats } = await kiinAfter([1, 20], calls);
    expect(calls.mock.calls.length).toBeLessThan(40);
    expect(stats.kills).toBe(4);
    expect(lastFrameAt).toBeGreaterThan(BEGAN + 19 * 60_000);
  });

  test("before the game begins the feed has no window, and nothing is read", async () => {
    const { t, game, frames } = await gameBeingRead();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 204 })));
    await t.action(internal.outbound.liveFeed.readLiveGame, { esportsGameId: game });
    expect(await frames()).toMatchObject({ reading: null, lastError: "the feed sent no window" });
  });
});

// spec/11, Live: Flol reads the feed once a minute for each live game.
test("a feed that never answers counts as a failed read, and the game is read again", async () => {
  const { t, game, frames } = await gameBeingRead();
  hungFetch();
  await t.action(internal.outbound.liveFeed.readLiveGame, { esportsGameId: game });
  expect((await frames()).lastError).toContain("timed out");
  expect(await booked(t, "readLiveGame")).toEqual([{ esportsGameId: game }]);
});

const PING_URL = "https://hc-ping.com/test-key";
/** A fetch stub Healthchecks answers OK on. */
const healthchecks = () => vi.fn<typeof fetch>(() => Promise.resolve(new Response("OK")));
/** Each ping the stub took: its URL and its body. */
const pings = (fetch: ReturnType<typeof healthchecks>) => fetch.mock.calls.map(([url, init]) => [url, init?.body]);

/** Each scheduled job (convex/crons.ts), by its check. */
const JOBS = [
  [JOB_CHECKS.scheduleRead, internal.outbound.schedulePage.readSchedules],
  [JOB_CHECKS.settledStats, internal.outbound.settledStats.fetchDueSeasons],
  [JOB_CHECKS.priceMoves, internal.squads.priceMoveStore.watchDeadlines],
  [JOB_CHECKS.finishWeeks, internal.gameweeks.finishWeek.watchWeeks],
] as const;

test.each(JOBS)("%s pings its Healthchecks check when it ends, and pings nothing with no ping URL set", async (check, job) => {
  const fetch = healthchecks();
  vi.stubGlobal("fetch", fetch);
  const t = convexTest(schema, modules);
  await t.action(job, {});
  expect(fetch).not.toHaveBeenCalled();
  vi.stubEnv(HEALTHCHECKS_SETTING, PING_URL);
  await t.action(job, {});
  expect(pings(fetch)).toEqual([[`${PING_URL}/${check}?create=1`, ""]]);
});

test("a job that throws pings its check as failed with the error, and still throws", async () => {
  vi.stubEnv(HEALTHCHECKS_SETTING, PING_URL);
  const fetch = healthchecks();
  vi.stubGlobal("fetch", fetch);
  await expect(watchedJob("a-job", () => Promise.reject(new Error("no season")))).rejects.toThrow("no season");
  expect(pings(fetch)).toEqual([[`${PING_URL}/a-job/fail?create=1`, "no season"]]);
});

test("a ping that doesn't reach Healthchecks is logged, and the job's result stands", async () => {
  vi.stubEnv(HEALTHCHECKS_SETTING, PING_URL);
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 503 })));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(watchedJob("a-job", () => Promise.resolve(7))).resolves.toBe(7);
  expect(log).toHaveBeenCalledWith("The a-job ping didn't reach Healthchecks: Healthchecks answered 503");
  log.mockRestore();
});
