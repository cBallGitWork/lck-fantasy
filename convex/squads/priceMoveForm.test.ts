import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import type { T } from "../leagues/store.setup";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { move, PRICE_LINES, seasonWithGames, storedFrom } from "./priceMoveStore.setup";
import { formPrice } from "./prices";
import { MS_PER_HOUR } from "../../shared/time";

const weekForm = internal.squads.priceMoveStore.weekForm;

/** Gameweek 1 not yet final, and BRION v KRX's listing on the league page: `wins` and its state. */
async function listed(t: T, lck: Id<"seasons">, wins: [number, number], state: Doc<"scheduledSeries">["state"]) {
  await patchGameweek(t, lck, 1, { state: "live" });
  await t.run((ctx) => ctx.db.insert("scheduledSeries", { season: lck, matchId: "m1", teams: ["BRO", "KRX"], startsAt: OE_GAME_1.startedAt, wins, bestOf: 3, games: [], started: [], state }));
}

/** BRION v KRX stored 1-0 to BRION, its games 2 and 3 not in. */
const halted = (t: T) =>
  t.run(async (ctx) => {
    const series = (await ctx.db.query("series").first())!;
    for (const game of (await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series._id)).collect()).filter((one) => one.gameNumber > 1)) {
      for (const row of await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect()) await ctx.db.delete(row._id);
      await ctx.db.delete(game._id);
    }
    await ctx.db.patch(series._id, { score: [1, 0] });
  });

/** Each coach's points per series in gameweek 1, as price form reads them. */
async function coachForm(t: T, lck: Id<"seasons">) {
  const form = await t.query(weekForm, { season: lck, gameweek: 1 });
  return Object.fromEntries(form.filter(({ key }) => key.startsWith("coach:")).map(({ key, series }) => [key, series]));
}

describe("a coach's form counts a series won or lost once it is over, as Points does (spec/05; spec/02, Price moves; #1268)", () => {
  test("a best of 3 stored 1-0, its listing still to finish at the deadline: game 1's points alone, and a coach priced on them doesn't move", async () => {
    const { t, lck } = await seasonWithGames();
    await listed(t, lck, [1, 0], "reading");
    await halted(t);
    // Game 1's 3 to BRION's coach and 0 to KRX's, with no +3 for BRION's lead nor −1 for KRX.
    expect(await coachForm(t, lck)).toEqual({ "coach:BRO": [3], "coach:KRX": [0] });
    await pricedOnForm(t, lck, { BRO: 3, KRX: 0 });
    await move(t, lck, 2);
    const next = await storedFrom(t, lck, 3);
    expect(next.has("BRO")).toBe(false);
    expect(next.has("KRX")).toBe(false);
  });

  test("stored in full at 1-2 as the listing has it, the win and loss count; a forfeit keeps its +3 and −1", async () => {
    const { t, lck } = await seasonWithGames();
    await listed(t, lck, [1, 2], "stopped");
    await t.run(async (ctx) => {
      const { teams } = (await ctx.db.query("series").first())!;
      const at = OE_GAME_1.startedAt + 6 * MS_PER_HOUR;
      await ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score: [2, 0], endedAt: at, settledStatsIn: true, waiting: [] });
    });
    // BRION's 3 from its games and −1 for the series lost; KRX's 7 and +3. Then the forfeit, BRION's.
    expect(await coachForm(t, lck)).toEqual({ "coach:BRO": [2, 3], "coach:KRX": [10, -1] });
  });
});

/** Each coach's first price set to what form gives `points` a series, so form alone moves him on any more or less. */
async function pricedOnForm(t: T, lck: Id<"seasons">, points: Record<string, number>) {
  await t.run(async (ctx) => {
    const settings = (await ctx.db.get(lck))!.settings.prices;
    for (const row of await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", 1)).collect()) {
      if (row.role !== "coach" || !(row.team in points)) continue;
      const week = { key: `coach:${row.team}`, role: row.role, won: row.won, teamShare: 1, weekSeriesPoints: [[points[row.team]!]], playedThisWeek: true, netTransfers: 0, owners: 0 };
      await ctx.db.patch(row._id, { won: formPrice(week, PRICE_LINES[0]!.line, settings)! });
    }
  });
}
