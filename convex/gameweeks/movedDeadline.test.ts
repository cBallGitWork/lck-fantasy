// spec/10-season-and-gameweeks.md:91-93: if the LCK moves a gameweek's first series, the deadline moves
// with it, still 15 minutes before, unless it has already passed. Saves made before it stand.
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork } from "../test.setup";
import { LCK_2027, LEC_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import type { ScheduledSeries } from "../feeds/schedulePage";
import { movedDeadlines } from "./movedDeadline";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

const MINUTES = LCK_2027.settings.deadlineMinutesBefore!;
const BEFORE = MINUTES * MS_PER_MINUTE;
/** Gameweek 4's deadline in data/lck, 15 minutes before its first series. */
const DEADLINE = Date.parse(LCK_2027.gameweeks.find((one) => one.number === 4)!.deadline);
const FIRST = DEADLINE + BEFORE;
const SECOND = FIRST + 3 * MS_PER_HOUR;

const series = (matchId: string, startsAt: number): ScheduledSeries => ({
  matchId,
  teams: ["T1", "GEN"],
  startsAt,
  over: false,
  games: [{ esportsGameId: `${matchId}-1`, number: 1 }],
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(DEADLINE - MS_PER_DAY);
  vi.stubGlobal("fetch", noNetwork);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Gameweek 4's two series stored at their first starts. */
async function loaded() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  await t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: [series("a", FIRST), series("b", SECOND)] });
  return t;
}
type Test = Awaited<ReturnType<typeof loaded>>;

const moveFirst = (t: Test, to: number) => t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: [series("a", to), series("b", SECOND)] });
const deadlineOf = async (t: Test, number: number) =>
  (await t.run((ctx) => ctx.db.query("gameweeks").collect())).find((one) => one.number === number)!.deadline;

describe("a week's deadline follows its first series", () => {
  test("the data holds the 15 minutes, for the LCK and the LEC", () => {
    expect([LCK_2027.settings.deadlineMinutesBefore, LEC_2027.settings.deadlineMinutesBefore]).toEqual([15, 15]);
  });

  test("a first series moved 2 hours earlier takes the deadline 2 hours earlier", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST - 2 * MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 2 * MS_PER_HOUR);
  });

  test("a first series moved later takes the deadline to 15 minutes before the week's new first", async () => {
    const t = await loaded();
    await moveFirst(t, SECOND + MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(SECOND - BEFORE);
  });

  test("a first series moved an hour later, still first, takes the deadline an hour later", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST + MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE + MS_PER_HOUR);
  });

  test("a deadline already passed stays where it was", async () => {
    const t = await loaded();
    vi.setSystemTime(DEADLINE + MS_PER_MINUTE);
    await moveFirst(t, FIRST + MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
  });

  test("a series moved that isn't the week's first leaves the deadline put", async () => {
    const t = await loaded();
    await t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: [series("a", FIRST), series("b", SECOND + MS_PER_HOUR)] });
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
  });
});

describe("movedDeadlines", () => {
  const gameweeks = [
    { number: 1, deadline: 0 },
    { number: 2, deadline: 7 * MS_PER_DAY },
    { number: 3, deadline: 14 * MS_PER_DAY },
  ];
  const week2First = 7 * MS_PER_DAY + BEFORE;

  test("a new deadline already gone is now, so no save is undone", () => {
    const at = 7 * MS_PER_DAY - 5 * MS_PER_MINUTE;
    const moved = [{ matchId: "a", from: week2First, to: 7 * MS_PER_DAY }];
    expect(movedDeadlines(gameweeks, [{ matchId: "a", startsAt: 7 * MS_PER_DAY }], moved, MINUTES, at)).toEqual([{ number: 2, deadline: at }]);
  });

  test("a series moved into the week before's play is that week's, and its own week opens with its next series", () => {
    const starts = [
      { matchId: "x", startsAt: 5 * MS_PER_DAY },
      { matchId: "a", startsAt: 4 * MS_PER_DAY },
      { matchId: "b", startsAt: 8 * MS_PER_DAY },
    ];
    const moved = [{ matchId: "a", from: week2First, to: 4 * MS_PER_DAY }];
    expect(movedDeadlines(gameweeks, starts, moved, MINUTES, MS_PER_DAY)).toEqual([{ number: 2, deadline: 8 * MS_PER_DAY - BEFORE }]);
  });

  test("a series postponed into the next week, before its first, opens that week (spec/10: HLE v KT)", () => {
    const starts = [
      { matchId: "a", startsAt: 13 * MS_PER_DAY },
      { matchId: "b", startsAt: 9 * MS_PER_DAY },
      { matchId: "c", startsAt: 14 * MS_PER_DAY + 2 * MS_PER_HOUR },
    ];
    const moved = [{ matchId: "a", from: week2First, to: 14 * MS_PER_DAY + MS_PER_HOUR }];
    starts[0]!.startsAt = moved[0]!.to;
    expect(movedDeadlines(gameweeks, starts, moved, MINUTES, MS_PER_DAY)).toEqual([
      { number: 2, deadline: 9 * MS_PER_DAY - BEFORE },
      { number: 3, deadline: 14 * MS_PER_DAY + MS_PER_HOUR - BEFORE },
    ]);
  });

  test("a week left with no series keeps its deadline, and the week it moves to opens with it", () => {
    const moved = [{ matchId: "a", from: week2First, to: 15 * MS_PER_DAY }];
    const changed = movedDeadlines(gameweeks, [{ matchId: "a", startsAt: 15 * MS_PER_DAY }], moved, MINUTES, MS_PER_DAY);
    expect(changed).toEqual([{ number: 3, deadline: 15 * MS_PER_DAY - BEFORE }]);
  });
});
