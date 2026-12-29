// Test fixtures for reading a live game (spec/11, Live): a frozen match-day clock, a season with games
// watched, and one read of the feed stored as the booked read would store it.
import { convexTest } from "convex-test";
import { afterEach, beforeEach, vi } from "vitest";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { LIVE_WINDOWS } from "./fixtures/live.fixture";
import type { LiveWindow } from "./liveWindow";
import { MS_PER_MINUTE } from "../../shared/time";

export const GAME = LIVE_WINDOWS.start.esportsGameId;
export const LIVE = LCK_2027.settings.live;
/** 25 Oct 2026, 21:00 UTC: 06:00 on the 26th in KST, so the whole test is one match day. */
export const T0 = Date.UTC(2026, 9, 25, 21, 0);
/** Reads start a second after the game is watched: convex-test moves a frozen clock on a
 *  millisecond for each write, so reads exactly at T0 would land a little late. */
export const at = (minutes: number) => T0 + 1000 + minutes * MS_PER_MINUTE;
export const FEED_404 = "the feed answered 404";

/** Each test on a fake clock at T0, never reaching the network: a booked read or email that ran would fail. */
export function onMatchDay() {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    vi.stubGlobal("fetch", noNetwork);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
}

export async function watched(...games: string[]) {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  for (const esportsGameId of games) await t.mutation(internal.feeds.live.watchLiveGame, { ...LCK, esportsGameId });
  return t;
}

export type Test = Awaited<ReturnType<typeof watched>>;

/** One read of the feed, `minutes` into the reads: a window, or a failure. */
export async function read(t: Test, minutes: number, got: LiveWindow | { error: string }, esportsGameId = GAME) {
  vi.setSystemTime(at(minutes));
  const sent = "error" in got ? { window: null, error: got.error } : { window: got };
  await t.mutation(internal.feeds.live.storeLiveRead, { esportsGameId, ...sent });
}

export const liveGame = (t: Test) => t.query(api.stats.live.liveGame, { esportsGameId: GAME });
/** The alerts stored, the newest first, as the admin's list shows them. */
export const alerts = (t: Test) => t.run((ctx) => ctx.db.query("alerts").order("desc").collect());
