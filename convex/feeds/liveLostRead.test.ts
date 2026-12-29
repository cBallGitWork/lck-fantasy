// #1173: Convex never retries an action, and a game's next read and its down check are booked only by storing
// its last read, so one read that dies mid-game would freeze its live points with nobody told (spec/11, Live).
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { SIM_SETTING } from "../admin/clock";
import { pendingJobs } from "../test.setup";
import { LIVE_WINDOWS } from "./fixtures/live.fixture";
import { alerts, at, FEED_404, GAME, LIVE, liveGame, onMatchDay, read, watched, type Test } from "./liveRead.fixture";

const { start, firstBlood } = LIVE_WINDOWS;

onMatchDay();

/** The cron's check for lost reads, `minutes` into the reads. */
async function check(t: Test, minutes: number) {
  vi.setSystemTime(at(minutes));
  await t.mutation(internal.feeds.live.readLostGames, {});
}

/** The reads booked to run from `minutes` on: convex-test never runs them, so a lost read is one never stored. */
const booked = async (t: Test, minutes: number) => (await pendingJobs(t, "readLiveGame")).filter((job) => job.scheduledTime >= at(minutes));

describe("a read that died on the way", () => {
  test("a game whose read is a few polls overdue is read again, and goes down as any does if nothing new comes", async () => {
    const t = await watched(GAME);
    await read(t, 0, start);
    // The read booked for minute 1 dies: nothing stores it, so nothing books another.
    await check(t, 3);
    expect(await booked(t, 3)).toEqual([]);
    await check(t, 4);
    expect(await booked(t, 4)).toHaveLength(1);
    await check(t, 4);
    expect(await booked(t, 4)).toHaveLength(1);
    await read(t, 4, { error: FEED_404 });
    expect((await liveGame(t))!.state).toBe("down");
    expect((await alerts(t)).map(({ kind }) => kind)).toEqual(["feedDown"]);
  });

  test("a healthy game is never read twice a minute", async () => {
    const t = await watched(GAME);
    for (let minute = 0; minute <= 10; minute++) {
      await read(t, minute, minute === 0 ? start : firstBlood);
      await check(t, minute + 0.9);
    }
    // One read booked when it was watched, and one by each read stored: none by the check.
    expect(await pendingJobs(t, "readLiveGame")).toHaveLength(12);
  });

  test("a down game still checked is read again; one past its season's stopAfterHours isn't", async () => {
    const t = await watched(GAME);
    await read(t, 0, start);
    for (const minute of [1, 2, 3]) await read(t, minute, { error: FEED_404 });
    expect((await liveGame(t))!.state).toBe("down");
    await check(t, 10);
    expect(await booked(t, 10)).toHaveLength(1);
    const stopAt = LIVE.stopAfterHours * 60;
    await check(t, stopAt);
    expect(await booked(t, stopAt)).toEqual([]);
  });

  test("on the sim the check books nothing: its replays have their own guard", async () => {
    const t = await watched(GAME);
    await read(t, 0, start);
    vi.stubEnv(SIM_SETTING, "true");
    await check(t, 10);
    expect(await booked(t, 10)).toEqual([]);
  });
});
