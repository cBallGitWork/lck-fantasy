import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { ALERT_SUBJECT } from "../admin/alerts";
import { LIVE_WINDOWS } from "../feeds/fixtures/live.fixture";
import schema from "../schema";
import { modules } from "../test.setup";
import { ALERT_EMAIL_TRIES, EMAIL_SETTINGS } from "./email";
import { HEALTHCHECKS_SETTING, JOB_CHECKS, watchedJob } from "./healthchecks";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const EMAIL = { subject: ALERT_SUBJECT, text: "Live game 1: the feed is down." };

/** Every setting an email needs, set. */
function emailSettings() {
  vi.stubEnv(EMAIL_SETTINGS.key, "re_test");
  vi.stubEnv(EMAIL_SETTINGS.admin, "admin@example.com");
  vi.stubEnv(EMAIL_SETTINGS.from, "flol@example.com");
}

/** A service that never answers, and time limits that run out at once: a fetch with no limit hangs. */
function hungFetch() {
  vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort(new Error("timed out")));
  vi.stubGlobal("fetch", (_url: string, init?: RequestInit) =>
    init?.signal?.aborted ? Promise.reject(init.signal.reason as Error) : new Promise(() => {}),
  );
}

/** The arguments of each run of `name` still booked. */
async function booked(t: ReturnType<typeof convexTest>, name: string) {
  const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  return jobs.filter((job) => job.name.includes(name) && job.state.kind === "pending").map((job) => job.args[0] as unknown);
}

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
  for (const [name, value] of [[EMAIL_SETTINGS.key, "re_test"], [EMAIL_SETTINGS.admin, "a@example.com"], [EMAIL_SETTINGS.from, "f@example.com"]]) vi.stubEnv(name!, value!);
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
