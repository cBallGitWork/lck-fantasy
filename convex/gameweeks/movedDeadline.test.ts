// spec/10-season-and-gameweeks.md:94-96: if the LCK moves a gameweek's first series, the deadline moves
// with it, still 15 minutes before, unless it has already passed. Saves made before it stand.
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork } from "../test.setup";
import { LCK_2027, LEC_2027, type SeasonFile } from "../world/season";
import { LCK } from "../world/season.fixture";
import type { ScheduledSeries } from "../feeds/schedulePage";
import { earlierFirsts, movedDeadlines } from "./movedDeadline";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import LEC_SCHEDULE from "../../data/lec/schedule-2027.json";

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

/** The season stored, no series listed yet. */
async function unlisted() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  return t;
}
type Test = Awaited<ReturnType<typeof unlisted>>;

const list = (t: Test, ...listed: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: listed });

/** Gameweek 4's two series stored at their first starts. */
async function loaded() {
  const t = await unlisted();
  await list(t, series("a", FIRST), series("b", SECOND));
  return t;
}

const moveFirst = (t: Test, to: number) => list(t, series("a", to), series("b", SECOND));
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
    await list(t, series("a", FIRST), series("b", SECOND + MS_PER_HOUR));
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
  });
});

/** Gameweek 5 as a later season file adds it, a week after gameweek 4. */
const WEEK_5 = DEADLINE + 7 * MS_PER_DAY;
/** The season file loaded again: gameweek 4's deadline as given, and gameweek 5 added. */
const reload = (t: Test, week4 = DEADLINE) => {
  const data: SeasonFile = structuredClone(LCK_2027);
  const last = data.gameweeks.find((one) => one.number === 4)!;
  last.deadline = new Date(week4).toISOString();
  data.gameweeks.push({ ...last, number: 5, deadline: new Date(WEEK_5).toISOString() });
  return t.mutation(internal.world.season.loadSeason, { data });
};

describe("a season file loaded again", () => {
  test("keeps a moved deadline, however often it is loaded or moved, and gives a new week the file's", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST + MS_PER_HOUR);
    await reload(t);
    await reload(t);
    expect([await deadlineOf(t, 4), await deadlineOf(t, 5)]).toEqual([DEADLINE + MS_PER_HOUR, WEEK_5]);
    await moveFirst(t, FIRST + 2 * MS_PER_HOUR);
    await reload(t);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE + 2 * MS_PER_HOUR);
  });

  test("with a moved week's deadline changed in the file takes the file's, and holds it at the next load", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST + MS_PER_HOUR);
    const corrected = DEADLINE + 30 * MS_PER_MINUTE;
    await reload(t, corrected);
    expect(await deadlineOf(t, 4)).toBe(corrected);
    await reload(t, corrected);
    expect(await deadlineOf(t, 4)).toBe(corrected);
  });

  test("sets the deadline of a week that never moved, though its series are listed", async () => {
    const t = await loaded();
    await reload(t, DEADLINE + MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE + MS_PER_HOUR);
  });

  test("leaves a moved deadline that has passed where it was, even where the file has changed it", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST - 2 * MS_PER_HOUR);
    vi.setSystemTime(DEADLINE - MS_PER_HOUR);
    await reload(t, DEADLINE + MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 2 * MS_PER_HOUR);
  });

  test("opens a new week earlier where the page already lists its first series earlier, and keeps that", async () => {
    const t = await loaded();
    await list(t, series("c", WEEK_5 + BEFORE - 2 * MS_PER_HOUR));
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
    await reload(t);
    await reload(t);
    expect([await deadlineOf(t, 4), await deadlineOf(t, 5)]).toEqual([DEADLINE, WEEK_5 - 2 * MS_PER_HOUR]);
  });
});

describe("a series first listed at a changed start", () => {
  test("earlier than its week's first was due takes the deadline with it, and a reload keeps it", async () => {
    const t = await unlisted();
    await list(t, series("a", FIRST - 2 * MS_PER_HOUR), series("b", SECOND));
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 2 * MS_PER_HOUR);
    await reload(t);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 2 * MS_PER_HOUR);
  });

  test("later than its week's first leaves the deadline put: the first may not be listed yet", async () => {
    const t = await unlisted();
    await list(t, series("b", SECOND));
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
  });

  test("once the deadline has passed leaves it put", async () => {
    const t = await unlisted();
    vi.setSystemTime(DEADLINE + MS_PER_MINUTE);
    await list(t, series("a", FIRST - MS_PER_HOUR));
    expect(await deadlineOf(t, 4)).toBe(DEADLINE);
  });

  test("a whole LEC split listed at once, week by week, moves no deadline", () => {
    const weeks = LEC_2027.gameweeks.map(({ number, deadline }) => ({ number, deadline: Date.parse(deadline) }));
    const starts = LEC_SCHEDULE.series.map(({ start }, i) => ({ matchId: String(i), startsAt: Date.parse(start) }));
    expect(earlierFirsts(weeks, starts, MINUTES, LEC_2027.competition.timeZone, 0)).toEqual([]);
  });

  test("the day a week opens is the competition's own, not UTC's", () => {
    const midnight = Date.UTC(2027, 0, 19, 15);
    const week = [{ number: 4, deadline: midnight + 9 * MS_PER_HOUR }];
    const at = (startsAt: number) => earlierFirsts(week, [{ matchId: "a", startsAt }], MINUTES, LCK_2027.competition.timeZone, 0);
    expect(at(midnight + MS_PER_HOUR)).toEqual([{ number: 4, deadline: midnight + MS_PER_HOUR - BEFORE }]);
    expect(at(midnight - MS_PER_HOUR)).toEqual([]);
  });

  test("a new deadline already gone is now", () => {
    const at = DEADLINE - 5 * MS_PER_MINUTE;
    expect(earlierFirsts([{ number: 4, deadline: DEADLINE }], [{ matchId: "a", startsAt: DEADLINE }], MINUTES, LCK_2027.competition.timeZone, at)).toEqual([{ number: 4, deadline: at }]);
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
