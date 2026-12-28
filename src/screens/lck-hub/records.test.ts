// A team's record is one record, on Fixtures and over its series' own page (spec/12, Series page: "as of now"; #1081):
// both read from one stored season, in the edge runtime, as convex-test runs the server there.
import { expect, test } from "vitest";
import { api } from "../../../convex/_generated/api";
import { world } from "../../../convex/gameweeks/pointsStore.fixture";
import { OE_GAME_1 } from "../../../convex/feeds/fixtures/oe.fixture";
import { LCK } from "../../../convex/world/season.fixture";
import { MS_PER_HOUR } from "../../../shared/time";
import { rowsOf, standingsOf } from "./server";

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
