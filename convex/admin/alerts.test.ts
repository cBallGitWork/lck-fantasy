// spec/11-live-points.md, Live: an admin alert emails at most once per region per match day; an email
// that fails is retried a few times, and until one gets through, the day's later alerts still try
// (Craig, 9 Dec 2026).
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import schema from "../schema";
import { modules } from "../test.setup";
import { ALERT_EMAIL_LOST_AFTER_MS, ALERT_EMAIL_TRIES, EMAIL_SETTINGS } from "../outbound/email";
import { MS_PER_DAY } from "../../shared/time";
import { hasOpenAlert, raiseAlert, type AlertHome } from "./alerts";

const LCK: AlertHome = { region: "Korea", timeZone: "Asia/Seoul" };
const LEC: AlertHome = { region: "EMEA", timeZone: "Europe/Berlin" };
/** 25 Oct 2026, 21:00 UTC: 06:00 on the 26th in KST and 23:00 on the 25th in Berlin. */
const T0 = Date.UTC(2026, 9, 25, 21, 0);

/** Resend's answers in turn, then OK for the rest; the calls it got. */
function resend(...answers: number[]) {
  const fetch = vi.fn(() => Promise.resolve(new Response("{}", { status: answers.shift() ?? 200 })));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [name, value] of [[EMAIL_SETTINGS.key, "re_test"], [EMAIL_SETTINGS.admin, "a@example.com"], [EMAIL_SETTINGS.from, "f@example.com"]] as const) vi.stubEnv(name, value);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const alert = (message: string) => ({ kind: "feedDown" as const, message, names: [message] });

async function raised(...homes: AlertHome[]) {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    for (const [i, home] of homes.entries()) await raiseAlert(ctx, alert(`Alert ${i}`), home);
  });
  return t;
}

/** Runs every booked email, retries too. A failure on the last try throws, as it does in Convex: that
 *  refusal is expected, any other error fails the test. */
async function sendAll(t: Awaited<ReturnType<typeof raised>>) {
  await t.finishAllScheduledFunctions(vi.runAllTimers).catch((e: unknown) => {
    if (!String(e).includes("Resend refused the email")) throw e;
  });
}

describe("an alert's email", () => {
  test("one a region's match day: the day's later alerts are rows only", async () => {
    const fetch = resend();
    const t = await raised(LCK, LCK, LCK);
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toHaveLength(3);
  });

  test("each region emails its own: an LCK and an LEC alert the same day are two emails", async () => {
    const fetch = resend();
    await sendAll(await raised(LCK, LEC));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("the next match day's first alert emails again", async () => {
    const fetch = resend();
    const t = await raised(LCK);
    await sendAll(t);
    vi.setSystemTime(T0 + MS_PER_DAY);
    await t.run((ctx) => raiseAlert(ctx, alert("Next day"), LCK));
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("a failed email is tried again until it gets through, and then the day emails no more", async () => {
    const fetch = resend(500);
    const t = await raised(LCK);
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(2);
    await t.run((ctx) => raiseAlert(ctx, alert("Later"), LCK));
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("one that fails every try gives up, and the day's next alert still tries", async () => {
    const fetch = resend(...Array<number>(ALERT_EMAIL_TRIES).fill(500));
    const t = await raised(LCK);
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(ALERT_EMAIL_TRIES);
    await t.run((ctx) => raiseAlert(ctx, alert("Later"), LCK));
    await sendAll(t);
    expect(fetch).toHaveBeenCalledTimes(ALERT_EMAIL_TRIES + 1);
    const rows = await t.run((ctx) => ctx.db.query("alerts").collect());
    expect(rows.map((row) => row.email)).toEqual(["failed", "sent"]);
  });

  test("one lost mid-try stops the day's emails only while it could still be trying", async () => {
    const fetch = resend();
    const t = await raised(LCK); // its email is booked but never runs: lost
    const later = async (ms: number) => {
      vi.setSystemTime(T0 + ms);
      await t.run((ctx) => raiseAlert(ctx, alert(`At ${ms}`), LCK));
    };
    await later(ALERT_EMAIL_LOST_AFTER_MS - 1);
    await later(ALERT_EMAIL_LOST_AFTER_MS);
    const rows = await t.run((ctx) => ctx.db.query("alerts").collect());
    expect(rows.map((row) => row.email)).toEqual(["pending", undefined, "pending"]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("an alert naming the same", () => {
  test("is matched name by name: a page with a comma in its address isn't two names", async () => {
    const t = convexTest(schema, modules);
    const open = await t.run(async (ctx) => {
      await raiseAlert(ctx, { kind: "feedDown", message: "Down", names: ["a,b"] }, LCK);
      return { same: await hasOpenAlert(ctx, "feedDown", ["a,b"]), two: await hasOpenAlert(ctx, "feedDown", ["a", "b"]), otherKind: await hasOpenAlert(ctx, "priceMove", ["a,b"]) };
    });
    expect(open).toEqual({ same: true, two: false, otherKind: false });
  });
});
