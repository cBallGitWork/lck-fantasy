// spec/11-live-points.md, Final (Craig, 8 Dec 2026): a player is known by his id; renamed, he keeps
// his picks, price and points. Renamed between splits, the new split's price names him by his new
// name, while his stored games keep his first (#1192).
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { DRX, OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { BRO_SQUAD, KRX_OE_ID, settleAll, SQUAD_PRICE, world, type Row } from "./pointsStore.fixture";
import { onlyStagesStored, patchGameweek } from "./gameweek.setup";
import { LCK } from "../world/season.fixture";
import { fullStrengthLine } from "../squads/squads.fixture";
import { nextPrices } from "../squads/prices";
import type * as Prices from "../squads/prices";
import { sum } from "../../shared/sum";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { storeMarkets } from "../world/markets";

// Each price move's weeks read, to see the form it is given.
vi.mock("../squads/prices", async (real) => {
  const prices = await real<typeof Prices>();
  return { ...prices, nextPrices: vi.fn(prices.nextPrices) };
});

afterEach(() => vi.clearAllMocks());

const store = internal.gameweeks.pointsStore;
/** BRION's squad with Clozer, its Captain, under his new name, as the next split prices him. */
const RENAMED_SQUAD = BRO_SQUAD.map((row): Row => (row[3] === "Clozer" ? ["mid", "BRO", "mid", "ClozerNew", true] : row));

/** The world with Clozer stored, then gameweek 2 made split 2's first, still live, pricing him as
 *  `handle`, and the series played in it, the file naming him ClozerNew. */
async function renamedInSplit2(handle: string) {
  const w = await world();
  await patchGameweek(w.t, w.season, 1, { deadline: OE_GAME_1.startedAt - MS_PER_DAY });
  await patchGameweek(w.t, w.season, 2, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR, split: 2, state: "live" });
  await w.t.run(async (ctx) => {
    await ctx.db.insert("prices", { season: w.season, fromGameweek: 2, team: "BRO", role: "mid", handle, won: SQUAD_PRICE });
    await storeMarkets(ctx, w.season);
  });
  const renamed = OE_FIXTURE_ROWS.map((row) => (row.playername === "Clozer" ? { ...row, playername: "ClozerNew" } : row));
  await w.t.mutation(internal.feeds.load.loadOracleElixir, { rows: renamed, league: OE_FIXTURE_LEAGUE });
  await settleAll(w.t);
  return w;
}

/** The world with Clozer's series in gameweek 1, split 1's; gameweek 2 onwards split 2, which prices him as ClozerNew
 *  and holds his next series, BRION's game 1 again 4 days later, the file naming him ClozerNew. `third` is gameweek 3's
 *  deadline, the ones after a day apart from tomorrow. */
async function playedBothSplits(third: number) {
  const w = await world();
  const { t, season } = w;
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
      if (row.number >= 2) await ctx.db.patch(row._id, { split: 2, state: "toCome" });
      if (row.number >= 4) await ctx.db.patch(row._id, { deadline: Date.now() + (row.number - 3) * MS_PER_DAY });
    }
    await ctx.db.patch(season, { priceLines: [fullStrengthLine(2)] });
    await ctx.db.insert("prices", { season, fromGameweek: 2, team: "BRO", role: "mid", handle: "ClozerNew", won: SQUAD_PRICE });
    await storeMarkets(ctx, season);
  });
  await patchGameweek(t, season, 3, { deadline: third });
  await onlyStagesStored(t, season);
  const rows = OE_FIXTURE_ROWS.filter((row) => row.gameid === OE_FIXTURE_GAMES[0]!.gameId).map((row) => ({
    ...row,
    gameid: `${row.gameid}-split2`,
    playername: row.playername === "Clozer" ? "ClozerNew" : row.playername!,
    teamid: row.teamid === DRX ? KRX_OE_ID : row.teamid!,
    date: new Date(Date.parse(`${row.date}Z`) + 4 * MS_PER_DAY).toISOString().slice(0, 19).replace("T", " "),
  }));
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });
  await settleAll(t);
  return w;
}

describe("a player renamed between splits, his season read under his new name (#1241)", () => {
  test("Stats lists him once, under his new name, with both splits' weeks; his form counts his split 1 week; his card both splits' series", async () => {
    const { t, season } = await playedBothSplits(Date.now() + MS_PER_DAY);
    for (const gameweek of [1, 2]) {
      const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: null });
      await t.mutation(internal.gameweeks.finishWeek.endWeek, { season, gameweek, counted: [], last: false, tally });
    }
    // As stored, each week's row keeps the handle that week's split held him by.
    const stored = await t.run(async (ctx) => (await ctx.db.query("weekStats").collect()).sort((a, b) => a.gameweek - b.gameweek));
    const first = stored[0]!.picks.find((pick) => pick.key === "player:Clozer")!;
    const second = stored[1]!.picks.find((pick) => pick.key === "player:ClozerNew")!;

    const stats = (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
    const rows = stats.picks.filter((pick) => pick.role === "mid" && pick.teamId === "BRO");
    expect(rows.map(({ id, name, left }) => ({ id, name, left }))).toEqual([{ id: "ClozerNew", name: "ClozerNew", left: undefined }]);
    const weeks = stats.weeks.map(({ gameweek, picks }) => ({ gameweek, points: picks.find((pick) => pick.key === "player:ClozerNew")?.points }));
    expect(weeks).toEqual([{ gameweek: 1, points: first.points }, { gameweek: 2, points: second.points }]);
    expect(stats.weeks.flatMap((week) => week.picks).some((pick) => pick.key === "player:Clozer")).toBe(false);
    expect(rows[0]!.form).toBe((first.points + second.points) / (first.series + second.series));

    const series = (await t.query(api.gameweeks.weekStats.seasonSeries, { ...LCK, key: "player:ClozerNew" }))!;
    expect(series.map(({ gameweek, won }) => ({ gameweek, won }))).toEqual([{ gameweek: 1, won: SQUAD_PRICE }, { gameweek: 2, won: SQUAD_PRICE }]);
    expect(sum(series.map((one) => one.points))).toBe(first.points + second.points);
  });

  test("his form at split 2's second deadline reaches back to his split 1 week", async () => {
    const { t, season } = await playedBothSplits(OE_GAME_1.startedAt + 7 * MS_PER_DAY);
    await t.action(internal.squads.priceMoveStore.movePrices, { season, gameweeks: [3] });
    const [[weeks]] = vi.mocked(nextPrices).mock.calls as unknown as [[{ key: string; weekSeriesPoints: number[][] }[]]];
    expect(weeks.find((week) => week.key === "player:ClozerNew")!.weekSeriesPoints).toHaveLength(2);
  });
});

describe("a player renamed between splits (#1192)", () => {
  test("priced under his new name, he scores for a squad holding him, his Captain's points included", async () => {
    const { t, season, entry } = await renamedInSplit2("ClozerNew");
    const week = await t.action(store.weekPointsOf, { season, gameweek: 2, entry: await entry("Ace", RENAMED_SQUAD, 2) });
    expect(week.mine!.picks.find((one) => one.pick.handle === "ClozerNew")!.points).toBeGreaterThan(0);
    expect(week.mine!.total).toBe(48);
  });

  test("priced under his old name, he still scores under it", async () => {
    const { t, season, entry } = await renamedInSplit2("Clozer");
    const week = await t.action(store.weekPointsOf, { season, gameweek: 2, entry: await entry("Ace", BRO_SQUAD, 2) });
    expect(week.mine!.total).toBe(48);
  });
});
