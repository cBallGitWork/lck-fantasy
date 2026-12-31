// spec/10-season-and-gameweeks.md:87-89: a series counts in the gameweek it is played, so HLE v KT put
// back from week 3 to week 4's Monday counts in week 4.
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027, LEC_2027 } from "../world/season";
import type { ScheduledSeries } from "../feeds/schedulePage";
import { codesByOeId } from "../world/teams";
import { movedDeadlines } from "./movedDeadline";
import { BEFORE, DEADLINE, deadlineOf, fakeClock, FIRST, FRIDAY, LATER, LCK_WEEK, list, MINUTES, MONDAY, SECOND, series, seriesOfTeam, unlisted } from "./movedDeadline.fixture";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

fakeClock();

describe("a series put back to the days before the next week's deadline", () => {
  test("an LCK one put back from Friday to Monday opens week 4: HLE have no series in week 3 and two in week 4", async () => {
    vi.setSystemTime(FRIDAY - MS_PER_DAY);
    const t = await unlisted();
    const hle = (matchId: string, startsAt: number) => ({ ...series(matchId, startsAt), teams: ["HLE", "KT"] });
    const week4 = [series("x", FIRST), { ...series("y", SECOND), teams: ["HLE", "DK"] }];
    await list(t, hle("a", FRIDAY), ...week4);
    expect((await seriesOfTeam(t, "HLE")).get(3)).toBe(1);
    await list(t, hle("a", MONDAY), ...week4);
    expect(await deadlineOf(t, 4)).toBe(MONDAY - BEFORE);
    const hleIn = await seriesOfTeam(t, "HLE");
    expect([hleIn.get(3), hleIn.get(4)]).toEqual([0, 2]);
  });

  test("a whole LCK night put back from Friday to Monday in one read opens week 4 with both series", async () => {
    vi.setSystemTime(FRIDAY - MS_PER_DAY);
    const t = await unlisted();
    const night = (day: number) => [series("a", day), { ...series("b", day + LATER), teams: ["HLE", "KT"] }];
    const week4 = [series("x", FIRST), series("y", SECOND)];
    await list(t, ...night(FRIDAY), ...week4);
    await list(t, ...night(MONDAY), ...week4);
    expect(await deadlineOf(t, 4)).toBe(MONDAY - BEFORE);
    const [t1In, hleIn] = [await seriesOfTeam(t, "T1"), await seriesOfTeam(t, "HLE")];
    expect([t1In.get(3), hleIn.get(3), hleIn.get(4)]).toEqual([0, 0, 1]);
  });

  describe("one halted part-way, its game 1 played on the Friday, stays in game 1's week: week 4's deadline stays (#1194)", () => {
    const t1Gen = (startsAt: number, wins?: number[]): ScheduledSeries => ({ ...series("a", startsAt), bestOf: 3, ...(wins && { wins }) });
    const week4 = [{ ...series("x", FIRST), teams: ["HLE", "DK"] }];

    test("won 1-0 on the page", async () => {
      vi.setSystemTime(FRIDAY - MS_PER_DAY);
      const t = await unlisted();
      await list(t, t1Gen(FRIDAY), ...week4);
      await list(t, t1Gen(FRIDAY, [1, 0]), ...week4);
      await list(t, t1Gen(MONDAY, [1, 0]), ...week4);
      expect(await deadlineOf(t, 4)).toBe(DEADLINE);
    });

    test("its game 1 stored, though the page names no win", async () => {
      vi.setSystemTime(FRIDAY - MS_PER_DAY);
      const t = await unlisted();
      await list(t, t1Gen(FRIDAY), ...week4);
      await t.run(async (ctx) => {
        const oeIds = [...codesByOeId(LCK_WEEK.name)].filter(([, code]) => code === "T1" || code === "GEN").map(([oeId]) => oeId);
        const teams = await Promise.all(oeIds.map((oeId) => ctx.db.insert("teams", { name: oeId, oeId })));
        const startedAt = FRIDAY + 10 * MS_PER_MINUTE;
        await ctx.db.insert("series", { teams, score: [1, 0], startedAt, endedAt: startedAt + MS_PER_HOUR, settledStatsIn: false, waiting: [] });
      });
      await list(t, t1Gen(MONDAY), ...week4);
      expect(await deadlineOf(t, 4)).toBe(DEADLINE);
    });

    test("it resumes on the Tuesday as HLE v KT is put back to Monday in one read: HLE v KT still opens week 4 (#1265)", async () => {
      vi.setSystemTime(FRIDAY - MS_PER_DAY);
      const t = await unlisted();
      const hle = (startsAt: number) => ({ ...series("b", startsAt), teams: ["HLE", "KT"] });
      await list(t, t1Gen(FRIDAY), hle(FRIDAY + LATER), ...week4);
      await list(t, t1Gen(FRIDAY, [1, 0]), hle(FRIDAY + LATER), ...week4);
      await list(t, t1Gen(MONDAY + MS_PER_DAY, [1, 0]), hle(MONDAY), ...week4);
      expect(await deadlineOf(t, 4)).toBe(MONDAY - BEFORE);
      const [t1In, kt] = [await seriesOfTeam(t, "T1"), await seriesOfTeam(t, "KT")];
      expect([t1In.get(3), t1In.get(4), kt.get(3), kt.get(4)]).toEqual([1, 0, 0, 1]);
    });
  });

  test("one put back over a week, from week 2's Sunday to Monday 18 January, opens week 4, not week 3 (#1209)", async () => {
    const week2Sunday = Date.UTC(2027, 0, 10, 10);
    const lateMonday = Date.UTC(2027, 0, 18, 10);
    vi.setSystemTime(week2Sunday - MS_PER_DAY);
    const t = await unlisted();
    const hle = (startsAt: number) => ({ ...series("a", startsAt), teams: ["HLE", "KT"] });
    const rest = [series("w3", FRIDAY), series("x", FIRST), { ...series("y", SECOND), teams: ["HLE", "DK"] }];
    await list(t, hle(week2Sunday), ...rest);
    const week3 = await deadlineOf(t, 3);
    await list(t, hle(lateMonday), ...rest);
    expect([await deadlineOf(t, 3), await deadlineOf(t, 4)]).toEqual([week3, lateMonday - BEFORE]);
    const hleIn = await seriesOfTeam(t, "HLE");
    expect([hleIn.get(2), hleIn.get(3), hleIn.get(4)]).toEqual([0, 0, 2]);
  });

  test("an LEC one put back from Friday to Monday stays in its week, which began the Friday", async () => {
    const lec = { competition: LEC_2027.competition.name, year: LEC_2027.year };
    const deadlines = LEC_2027.gameweeks.slice(0, 2).map(({ deadline }) => Date.parse(deadline));
    vi.setSystemTime(deadlines[0]! - MS_PER_DAY);
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    const lecSeries = (matchId: string, start: string, teams: string[]) => ({ ...series(matchId, Date.parse(start)), teams });
    const opener = lecSeries("a", "2027-01-15T16:00:00Z", ["VIT", "GX"]);
    const week2 = lecSeries("c", "2027-01-21T16:00:00Z", ["SHFT", "SK"]);
    const listLec = (...listed: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...lec, series: listed });
    await listLec(opener, lecSeries("b", "2027-01-15T18:15:00Z", ["MKOI", "KC"]), week2);
    await listLec(opener, lecSeries("b", "2027-01-18T19:30:00Z", ["MKOI", "KC"]), week2);
    expect([await deadlineOf(t, 1), await deadlineOf(t, 2)]).toEqual(deadlines);
    expect((await seriesOfTeam(t, "MKOI")).get(1)).toBe(1);
  });
});

describe("movedDeadlines: a series put back from Friday to the next week's Monday", () => {
  const weeks = [3, 4].map((number) => ({ number, deadline: Date.parse(LCK_2027.gameweeks.find((one) => one.number === number)!.deadline) }));
  const putBack = [{ matchId: "a", listedAt: FRIDAY, from: FRIDAY, to: MONDAY }];
  const starts = [{ matchId: "a", startsAt: MONDAY }, { matchId: "b", startsAt: FIRST }];
  const at = FRIDAY - MS_PER_DAY;

  test("opens the next week where the competition's week starts on Monday, and stays where it names no day", () => {
    expect(movedDeadlines(weeks, starts, putBack, MINUTES, LCK_WEEK, at)).toEqual([{ number: 4, deadline: MONDAY - BEFORE }]);
    expect(movedDeadlines(weeks, starts, putBack, MINUTES, { ...LCK_WEEK, weekStartsOn: undefined }, at)).toEqual([]);
  });

  test("stays in its week while one of its own week plays after it", () => {
    const later = [...starts, { matchId: "c", startsAt: MONDAY + 3 * MS_PER_HOUR }];
    expect(movedDeadlines(weeks, later, putBack, MINUTES, LCK_WEEK, at)).toEqual([]);
  });

  test("a whole night put back opens the next week with both, whatever the order of the moves", () => {
    const night = [
      { matchId: "a", listedAt: FRIDAY, from: FRIDAY, to: MONDAY },
      { matchId: "c", listedAt: FRIDAY + LATER, from: FRIDAY + LATER, to: MONDAY + LATER },
    ];
    const both = [...starts, { matchId: "c", startsAt: MONDAY + LATER }];
    for (const moves of [night, [...night].reverse()]) {
      expect(movedDeadlines(weeks, both, moves, MINUTES, LCK_WEEK, at)).toEqual([{ number: 4, deadline: MONDAY - BEFORE }]);
    }
  });
});
