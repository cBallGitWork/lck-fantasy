// A player who left after a split keeps his card and his weeks in Stats (#1157): Split 2 doesn't price him, yet
// seasonStats lists him at his last price, as left, while the front door's list still leaves him off.
import { expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import { T1_SQUAD, world as stored } from "../../convex/gameweeks/pointsStore.fixture";
import { season, world } from "../../convex/squads/weekStore.setup";
import { playerKey } from "../../convex/squads/squad";
import { priceRowsOf } from "../../convex/world/season";
import { LCK } from "../../convex/world/season.fixture";
import { PLAYERS } from "../screens/stats/stats";
import { statsRowsOf } from "../screens/stats/server";
import { headOf, pickAt, teammatesOf } from "./card";

const POINTS = 7;

test("a Split 1 player with a counted week and no Split 2 price still has his card and his week's points in Split 2", async () => {
  const { t, seasonId, pass } = await world(season([1, 2, 2]));
  const split1Won = await t.run(async (ctx) => {
    const rows = (await ctx.db.query("prices").collect()).filter((row) => row.handle === "Faker");
    for (const row of rows) if (row.fromGameweek === 2) await ctx.db.delete(row._id);
    await ctx.db.insert("weekStats", { season: seasonId, gameweek: 1, managers: 1, picks: [{ key: "player:Faker", owners: 1, games: 2, series: 1, points: POINTS, lines: {} }] });
    return rows.find((row) => row.fromGameweek === 1)!.won;
  });
  await pass(1);

  const stats = (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  expect(stats.picks.find((pick) => pick.id === "Faker")).toMatchObject({ teamId: "T1", won: split1Won, left: true });
  expect(stats.picks.find((pick) => pick.id === "Zeus")!.left).toBeUndefined();
  expect(pickAt(stats, "faker", false)?.id).toBe("Faker");
  // Off his old team's list on a team-mate's card.
  expect(teammatesOf(stats, "T1").map(({ id }) => id)).not.toContain("faker");
  const week1 = statsRowsOf(stats, { tab: PLAYERS, span: "week-1" }, new Set());
  expect(week1.find((row) => row.id === "faker")?.points).toBe(POINTS);
  expect((await t.query(api.signIn.frontDoor.frontDoor, LCK))!.picks.map((pick) => pick.id)).not.toContain("Faker");
});

test("a signing with a counted week and never a price has his card and his week's points, at no price, and stays off sale (#1201)", async () => {
  const { t, season: seasonId, entry } = await stored();
  await t.run(async (ctx) => {
    for (const row of await priceRowsOf(ctx, seasonId)) if (row.handle === "LazyFeel") await ctx.db.delete(row._id);
  });
  await entry("Bea", T1_SQUAD);
  const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek: 1, cursor: null });
  await t.mutation(internal.gameweeks.finishWeek.endWeek, { season: seasonId, gameweek: 1, counted: [], last: false, tally });

  const stats = (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  expect(stats.picks.find((pick) => pick.id === "LazyFeel")).toMatchObject({ teamId: "KRX", role: "bot", won: null, left: true });
  const card = pickAt(stats, "lazyfeel", false);
  expect(card?.id).toBe("LazyFeel");
  expect(headOf(stats, card!).priceM).toBeNull();
  const scored = stats.weeks[0]!.picks.find((pick) => pick.key === playerKey("LazyFeel"))!.points;
  expect(scored).not.toBe(0);
  const week1 = statsRowsOf(stats, { tab: PLAYERS, span: "week-1" }, new Set());
  expect(week1.find((row) => row.id === "lazyfeel")).toMatchObject({ priceM: null, points: scored });
  expect((await t.query(api.signIn.frontDoor.frontDoor, LCK))!.picks.map((pick) => pick.id)).not.toContain("LazyFeel");
});
