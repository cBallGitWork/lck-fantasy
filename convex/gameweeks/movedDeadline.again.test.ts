// spec/10-season-and-gameweeks.md:94-96: a week's deadline moves with its first series, and :92-93: a
// series before the season's first deadline counts for nobody. A series keeps the week it was first
// listed in when it moves again, or moves far and back (#1301).
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027, LEC_2027 } from "../world/season";
import type { ScheduledSeries } from "../feeds/schedulePage";
import { BEFORE, DEADLINE, deadlineOf, fakeClock, FIRST, list, SECOND, series, seriesOfTeam, unlisted } from "./movedDeadline.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

fakeClock();

describe("LEC week 1's opener, VIT v GX on Friday 15 January, moved earlier", () => {
  const lec = { competition: LEC_2027.competition.name, year: LEC_2027.year };
  const WEEK_1 = Date.parse(LEC_2027.gameweeks.find((one) => one.number === 1)!.deadline);
  const OPENER = Date.parse("2027-01-15T16:00:00Z");
  const vitGx = (startsAt: number) => ({ ...series("a", startsAt), teams: ["VIT", "GX"] });
  const mkoiKc = { ...series("b", Date.parse("2027-01-15T18:15:00Z")), teams: ["MKOI", "KC"] };

  /** The LEC season stored, the clock the day before week 1's deadline. */
  async function lecSeason() {
    vi.setSystemTime(WEEK_1 - MS_PER_DAY);
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    const listLec = (...listed: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...lec, series: listed });
    return { t, listLec };
  }

  test("the file's deadline is 15 minutes before VIT v GX", () => {
    expect(WEEK_1).toBe(OPENER - BEFORE);
  });

  test("an hour earlier and then another hour takes the deadline with it both times, and VIT v GX counts in week 1", async () => {
    const { t, listLec } = await lecSeason();
    await listLec(vitGx(OPENER), mkoiKc);
    await listLec(vitGx(OPENER - MS_PER_HOUR), mkoiKc);
    expect(await deadlineOf(t, 1)).toBe(OPENER - MS_PER_HOUR - BEFORE);
    await listLec(vitGx(OPENER - 2 * MS_PER_HOUR), mkoiKc);
    expect(await deadlineOf(t, 1)).toBe(OPENER - 2 * MS_PER_HOUR - BEFORE);
    expect((await seriesOfTeam(t, "VIT")).get(1)).toBe(1);
  });

  test("first listed an hour early and then moved an hour earlier again takes the deadline with it both times", async () => {
    const { t, listLec } = await lecSeason();
    await listLec(vitGx(OPENER - MS_PER_HOUR), mkoiKc);
    expect(await deadlineOf(t, 1)).toBe(OPENER - MS_PER_HOUR - BEFORE);
    await listLec(vitGx(OPENER - 2 * MS_PER_HOUR), mkoiKc);
    expect(await deadlineOf(t, 1)).toBe(OPENER - 2 * MS_PER_HOUR - BEFORE);
    expect((await seriesOfTeam(t, "VIT")).get(1)).toBe(1);
  });

  test("one the day before the first deadline, moved earlier, stays out and leaves the deadline", async () => {
    const { t, listLec } = await lecSeason();
    const thursday = OPENER - MS_PER_DAY;
    const early = (startsAt: number) => ({ ...series("c", startsAt), teams: ["SHFT", "SK"] });
    await listLec(early(thursday), vitGx(OPENER), mkoiKc);
    await listLec(early(thursday - MS_PER_HOUR), vitGx(OPENER), mkoiKc);
    expect(await deadlineOf(t, 1)).toBe(WEEK_1);
    expect((await seriesOfTeam(t, "SHFT")).get(1)).toBe(0);
  });
});

describe("LCK week 3's last series, T1 v Gen.G on Sunday 17 January, put back past week 4's opener and restored", () => {
  const WEEK_3 = Date.parse(LCK_2027.gameweeks.find((one) => one.number === 3)!.deadline);
  const SUNDAY = Date.UTC(2027, 0, 17, 10);
  const WEDNESDAY = Date.UTC(2027, 0, 20, 12);

  test("leaves every deadline and week as it was", async () => {
    vi.setSystemTime(WEEK_3 - MS_PER_DAY);
    const t = await unlisted();
    const week3 = (last: number) => [{ ...series("o", WEEK_3 + BEFORE), teams: ["NS", "BFX"] }, { ...series("s", last), teams: ["T1", "GEN"] }];
    const week4 = [{ ...series("x", FIRST), teams: ["HLE", "KT"] }, { ...series("y", SECOND), teams: ["DK", "BRO"] }];
    await list(t, ...week3(SUNDAY), ...week4);
    await list(t, ...week3(WEDNESDAY), ...week4);
    await list(t, ...week3(SUNDAY), ...week4);
    expect([await deadlineOf(t, 3), await deadlineOf(t, 4)]).toEqual([WEEK_3, DEADLINE]);
    const t1In = await seriesOfTeam(t, "T1");
    expect([t1In.get(3), t1In.get(4)]).toEqual([1, 0]);
  });
});
