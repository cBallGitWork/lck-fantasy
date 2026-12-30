// A player who left after a split keeps his card and his weeks in Stats (#1157): Split 2 doesn't price him, yet
// seasonStats lists him at his last price, as left, while the front door's list still leaves him off.
import { createElement } from "react";
import { expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { T1_SQUAD, world as stored } from "../../convex/gameweeks/pointsStore.fixture";
import { season, world } from "../../convex/squads/weekStore.setup";
import { playerKey } from "../../convex/squads/squad";
import { priceRowsOf } from "../../convex/world/season";
import { storeMarkets } from "../../convex/world/markets";
import { LCK } from "../../convex/world/season.fixture";
import { MS_PER_DAY } from "../../shared/time";
import { PLAYERS } from "../screens/stats/stats";
import { statsRowsOf } from "../screens/stats/server";
import { PlayerCardPage } from "../screens/player-card";
import { CARD_FROM_POINTS } from "../screens/player-card/fixtures";
import { WORDS } from "../screens/player-card/words";
import { html, plain } from "../testing/render";
import { comingRowsOf, headOf, pickAt, playedRowsOf, teammatesOf, weekRowsOf } from "./card";
import type { ShownWeek } from "./liveWeek";

const POINTS = 7;

test("a Split 1 player with a counted week and no Split 2 price still has his card and his week's points in Split 2", async () => {
  const { t, seasonId, pass } = await world(season([1, 2, 2]));
  const split1Won = await t.run(async (ctx) => {
    const rows = (await ctx.db.query("prices").collect()).filter((row) => row.handle === "Faker");
    for (const row of rows) if (row.fromGameweek === 2) await ctx.db.delete(row._id);
    await storeMarkets(ctx, seasonId);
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

test("one who has left has no series to come, no rows this week but his own, and no Buy, his Split 1 history kept (#1200)", async () => {
  const { t, seasonId, pass } = await world(season([1, 2, 2]));
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("prices").collect()) if (row.handle === "Faker" && row.fromGameweek === 2) await ctx.db.delete(row._id);
    await storeMarkets(ctx, seasonId);
    await ctx.db.insert("weekStats", { season: seasonId, gameweek: 1, managers: 1, picks: [{ key: "player:Faker", owners: 1, games: 2, series: 1, points: POINTS, lines: {} }] });
  });
  await pass(1);
  const stats = (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  const faker = pickAt(stats, "faker", false)!;
  const mate = stats.picks.find((pick) => pick.teamId === "T1" && pick.role !== "coach" && pick.left !== true)!;
  const now = Date.now();
  const day = MS_PER_DAY;
  const played = { id: "t1-gen-2" as Id<"series">, gameweek: 2, startsAt: now - day, teams: ["T1", "GEN"] as [string, string], score: [2, 0] as [number, number] };
  const coming = { id: "t1-hle-2", gameweek: 2, startsAt: now + day, teams: ["T1", "HLE"] as [string, string] };
  const split1 = { id: "t1-kt-1" as Id<"series">, gameweek: 1, startsAt: now - 8 * day, teams: ["T1", "KT"] as [string, string], score: [2, 1] as [number, number] };
  const schedule = { split: 2, gameweek: 2, deadline: null, nextDeadline: null, stages: [], series: [split1, played, { ...coming, score: null }], listed: [], simNow: null };
  const week: ShownWeek = { final: false, series: [{ id: played.id, startedAt: played.startsAt, teams: played.teams, score: played.score, state: "notFinal", picks: [] }], toCome: [coming] };
  const zone = "UTC";

  // T1's series are his team-mate's, never Faker's now he has left.
  expect(comingRowsOf({ schedule, week, pick: mate, now }, zone).map(({ id }) => id)).toEqual([coming.id]);
  expect(weekRowsOf(week, 2, mate, zone).rows.map(({ id }) => id)).toEqual([played.id, coming.id]);
  expect(comingRowsOf({ schedule, week, pick: faker, now }, zone)).toEqual([]);
  expect(weekRowsOf(week, 2, faker, zone)).toEqual({ rows: [], total: 0 });
  const history = [{ series: split1.id, gameweek: 1, startedAt: split1.startsAt, opponent: "KT", started: true, champions: ["Azir", "Orianna"], won: 1, points: POINTS }];
  expect(playedRowsOf({ stored: history, schedule, week, pick: faker, coach: false }, zone).map(({ id, points }) => [id, points])).toEqual([[split1.id, POINTS]]);

  // No Buy on his card from Stats; still Buy for one on sale.
  const keys = (left: boolean) => plain(html(createElement(PlayerCardPage, { card: CARD_FROM_POINTS, id: "faker", mine: false, left })));
  expect(keys(true)).not.toContain(WORDS.transferIn);
  expect(keys(false)).toContain(WORDS.transferIn);
});

test("in his split's last week, past its deadline, one the next split doesn't price keeps that week's series to come and none of the next split's (#1279)", async () => {
  const { t, seasonId, pass } = await world(season([1, 2, 2]));
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("prices").collect()) if (row.handle === "Faker" && row.fromGameweek === 2) await ctx.db.delete(row._id);
    await storeMarkets(ctx, seasonId);
    await ctx.db.insert("weekStats", { season: seasonId, gameweek: 1, managers: 1, picks: [{ key: "player:Faker", owners: 1, games: 2, series: 1, points: POINTS, lines: {} }] });
  });
  await pass(1);
  const stats = (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  const faker = pickAt(stats, "faker", false)!;
  expect(faker).toMatchObject({ teamId: "T1", left: true });
  const now = Date.now();
  const day = MS_PER_DAY;
  const final = { id: "t1-hle-1", gameweek: 1, startsAt: now + day, teams: ["T1", "HLE"] as [string, string] };
  const split2 = { id: "t1-gen-2", gameweek: 2, startsAt: now + 7 * day, teams: ["T1", "GEN"] as [string, string] };
  const schedule = { split: 1, gameweek: 1, deadline: null, nextDeadline: null, stages: [], series: [{ ...final, score: null }, { ...split2, score: null }], listed: [], simNow: null };
  const week: ShownWeek = { final: false, series: [], toCome: [final] };
  const zone = "UTC";

  expect(comingRowsOf({ schedule, week, pick: faker, now }, zone).map(({ id }) => id)).toEqual([final.id]);
  expect(weekRowsOf(week, 1, faker, zone).rows.map(({ id }) => id)).toEqual([final.id]);
  expect(weekRowsOf({ ...week, toCome: [split2] }, 2, faker, zone).rows).toEqual([]);
});

test("a signing with a counted week and never a price has his card and his week's points, at no price, and stays off sale (#1201)", async () => {
  const { t, season: seasonId, entry } = await stored();
  await t.run(async (ctx) => {
    for (const row of await priceRowsOf(ctx, seasonId)) if (row.handle === "LazyFeel") await ctx.db.delete(row._id);
    await storeMarkets(ctx, seasonId);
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

  // Not a leaver: KRX's series to come are his (#1279), still with no Buy; Faker, who has left, has none.
  const now = Date.now();
  const coming = { id: "krx-t1-2", gameweek: 2, startsAt: now + MS_PER_DAY, teams: ["KRX", "T1"] as [string, string] };
  const schedule = { split: 1, gameweek: 2, deadline: null, nextDeadline: null, stages: [], series: [{ ...coming, score: null }], listed: [], simNow: null };
  const week: ShownWeek = { final: false, series: [], toCome: [coming] };
  expect(comingRowsOf({ schedule, week, pick: card!, now }, "UTC").map(({ id }) => id)).toEqual([coming.id]);
  expect(weekRowsOf(week, 2, card!, "UTC").rows.map(({ id }) => id)).toEqual([coming.id]);
  expect(plain(html(createElement(PlayerCardPage, { card: CARD_FROM_POINTS, id: "lazyfeel", mine: false, left: card!.left === true })))).not.toContain(WORDS.transferIn);
  const leaver = { ...card!, id: "Faker", teamId: "T1", won: 1 };
  expect(comingRowsOf({ schedule, week, pick: leaver, now }, "UTC")).toEqual([]);
});
