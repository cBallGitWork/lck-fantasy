// A split's last stored week with a stage of it still to load, such as the LEC's play-offs, added once their dates
// are out (spec/10, The road to launch; spec/02, Price moves; #1198): an admin is told before its deadline, and its
// price move waits for the next week, never stored as one that moves none.
import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { world, type T } from "../leagues/store.setup";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { fullStrengthLine } from "./squads.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

const job = async (t: T) => {
  await t.mutation(internal.squads.priceMoveStore.moveDuePrices, {});
  await t.finishAllScheduledFunctions(vi.runAllTimers);
};
const moves = (t: T) => t.run((ctx) => ctx.db.query("priceMoves").collect());
const stageAlerts = (t: T) => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).filter((alert) => alert.kind === "stagesToLoad"));

/** Gameweeks 1 to 3's deadlines passed and 4's, the split's last stored, a day off; its Play-In and Playoffs have no weeks. */
async function season(): Promise<{ t: T; lck: Id<"seasons"> }> {
  const { t, lck } = await world();
  await t.run(async (ctx) => {
    await ctx.db.patch(lck, { priceLines: [fullStrengthLine(1)] });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) {
      await ctx.db.patch(gameweek._id, { deadline: Date.now() + (gameweek.number <= 3 ? -MS_PER_HOUR : MS_PER_DAY) });
    }
  });
  return { t, lck };
}

afterEach(() => vi.useRealTimers());

describe("a split's last stored week with a stage still to load (#1198)", () => {
  test("is one admin alert before its deadline, naming the stages", async () => {
    vi.useFakeTimers();
    const { t } = await season();
    await job(t);
    await job(t);
    const alerts = await stageAlerts(t);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]!.message).toContain("gameweek 4 is the last week stored for LCK Cup, but Play-In and Playoffs have none");
    expect(await moves(t)).toMatchObject([{ gameweek: 3 }]);
  });

  test("moves no prices at its deadline until the next week is stored, then moves them", async () => {
    vi.useFakeTimers();
    const { t, lck } = await season();
    await job(t);
    await patchGameweek(t, lck, 4, { deadline: Date.now() - MS_PER_HOUR });
    await job(t);
    await job(t);
    expect((await moves(t)).map((run) => run.gameweek)).toEqual([3]);
    expect(await t.run((ctx) => ctx.db.query("alerts").collect())).toHaveLength(1);
    await t.run((ctx) => ctx.db.insert("gameweeks", { season: lck, number: 5, split: 1, deadline: Date.now() + 7 * MS_PER_DAY, state: "toCome", stage: "Play-In" }));
    await job(t);
    expect(await moves(t)).toMatchObject([{ gameweek: 3 }, { gameweek: 4, moved: expect.any(Number) }]);
  });

  test("a move asked for anyway is a broken call, said so, and stores nothing", async () => {
    const { t, lck } = await season();
    await patchGameweek(t, lck, 4, { deadline: Date.now() - MS_PER_HOUR });
    await expect(t.action(internal.squads.priceMoveStore.movePrices, { season: lck, gameweeks: [4] })).rejects.toThrow("waits for the next week");
    expect(await moves(t)).toEqual([]);
  });
});
