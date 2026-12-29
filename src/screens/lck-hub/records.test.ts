// A team's record is one record, on Fixtures and over its series' own page (spec/12, Series page: "as of now"; #1081):
// both read from one stored season, in the edge runtime, as convex-test runs the server there.
import { expect, test } from "vitest";
import { api } from "../../../convex/_generated/api";
import { world } from "../../../convex/gameweeks/pointsStore.fixture";
import { OE_GAME_1 } from "../../../convex/feeds/fixtures/oe.fixture";
import { LCK } from "../../../convex/world/season.fixture";
import { MS_PER_HOUR } from "../../../shared/time";
import { lckOeId } from "../../../convex/world/teams.fixture";
import { hubOf, rowsOf, standingsOf } from "./server";
import type { HubWeek } from "./types";

const START = OE_GAME_1.startedAt;

test("a series the league page has over but no stats yet is in both teams' records on both pages", async () => {
  const { t, season } = await world();
  const listed = { season, bestOf: 3, games: [], started: [] };
  await t.run(async (ctx) => {
    await ctx.db.insert("scheduledSeries", { ...listed, matchId: "m1", startsAt: START + 5 * MS_PER_HOUR, teams: ["T1", "BRO"], wins: [2, 1], state: "stopped" });
    // The one that is stored, as the page lists it: counted once. One under way counts for nobody.
    await ctx.db.insert("scheduledSeries", { ...listed, matchId: "m0", startsAt: START, teams: ["BRO", "KRX"], wins: [0, 2], state: "stopped" });
    await ctx.db.insert("scheduledSeries", { ...listed, matchId: "m2", startsAt: START + 24 * MS_PER_HOUR, teams: ["T1", "BRO"], wins: [1, 0], state: "reading" });
  });
  const place = (await t.query(api.gameweeks.seriesPage.seriesPlace, { ...LCK, series: "m1" }))!;
  expect(Object.fromEntries(place.teams.map((team, i) => [team, place.records[i]]))).toEqual({ T1: [1, 0], BRO: [0, 2] });
  const table = standingsOf(rowsOf((await t.query(api.gameweeks.seasonSchedule.seasonSchedule, LCK))!));
  const onFixtures = (code: string) => table.filter(({ team }) => team === code).map(({ won, lost }) => [won, lost]);
  expect(place.teams.map(onFixtures)).toEqual(place.records.map((record) => [record]));
});

test("a series stored part-way that the league page has over is in both records on both pages, and under Results at the page's score", async () => {
  const { t, season } = await world();
  const startsAt = START + 5 * MS_PER_HOUR;
  await t.run(async (ctx) => {
    const team = async (code: string) => (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", lckOeId(code))).unique())!._id;
    // The stats file read part-way: only T1's 1-0 is stored, where BRO won 1-2.
    await ctx.db.insert("series", { startedAt: startsAt, teams: [await team("T1"), await team("BRO")], score: [1, 0], endedAt: startsAt + MS_PER_HOUR, settledStatsIn: false, waiting: [] });
    await ctx.db.insert("scheduledSeries", { season, matchId: "m1", startsAt, teams: ["T1", "BRO"], wins: [1, 2], bestOf: 3, games: [], started: [], state: "stopped" });
  });
  const place = (await t.query(api.gameweeks.seriesPage.seriesPlace, { ...LCK, series: "m1" }))!;
  expect(Object.fromEntries(place.teams.map((team, i) => [team, place.records[i]]))).toEqual({ T1: [0, 1], BRO: [1, 1] });
  const read = (await t.query(api.gameweeks.seasonSchedule.seasonSchedule, LCK))!;
  const table = standingsOf(rowsOf(read));
  const onFixtures = (code: string) => table.filter(({ team }) => team === code).map(({ won, lost }) => [won, lost]);
  expect(place.teams.map(onFixtures)).toEqual(place.records.map((record) => [record]));
  const tabs = hubOf(read, [], startsAt, "UTC").stages.map(({ fixtures, results }) => ({ fixtures, results }));
  const t1Of = (weeks: HubWeek[]) => weeks.flatMap(({ series }) => series).filter(({ home, away }) => home === "T1" || away === "T1");
  expect(tabs.flatMap(({ fixtures }) => t1Of(fixtures))).toEqual([]);
  expect(tabs.flatMap(({ results }) => t1Of(results))).toMatchObject([{ home: "T1", away: "BRO", score: [1, 2] }]);
});
