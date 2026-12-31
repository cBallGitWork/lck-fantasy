// spec/10-season-and-gameweeks.md:94-96: if the LCK moves a gameweek's first series, the deadline moves
// with it, still 15 minutes before, unless it has already passed. Saves made before it stand.
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { LCK_2027, LEC_2027, type SeasonFile } from "../world/season";
import { earlierFirsts, movedDeadlines } from "./movedDeadline";
import { BEFORE, DEADLINE, deadlineOf, fakeClock, FIRST, LCK_WEEK, list, MINUTES, SECOND, series, seriesOfTeam, type Test, unlisted } from "./movedDeadline.fixture";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import LEC_SCHEDULE from "../../data/lec/schedule-2027.json";

fakeClock();

/** Gameweek 4's two series stored at their first starts. */
async function loaded() {
  const t = await unlisted();
  await list(t, series("a", FIRST), series("b", SECOND));
  return t;
}

const moveFirst = (t: Test, to: number) => list(t, series("a", to), series("b", SECOND));

describe("a week's deadline follows its first series", () => {
  test("the data holds the 15 minutes, for the LCK and the LEC", () => {
    expect([LCK_2027.settings.deadlineMinutesBefore, LEC_2027.settings.deadlineMinutesBefore]).toEqual([15, 15]);
  });

  test("a first series moved 2 hours earlier takes the deadline 2 hours earlier", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST - 2 * MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 2 * MS_PER_HOUR);
  });

  test("a first series moved earlier twice takes the deadline with it both times", async () => {
    const t = await loaded();
    await moveFirst(t, FIRST - 2 * MS_PER_HOUR);
    await moveFirst(t, FIRST - 3 * MS_PER_HOUR);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - 3 * MS_PER_HOUR);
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

describe("a series moved and then moved back, or two swapping slots, leave each week as it was (#1209)", () => {
  const WEEK_3 = Date.parse(LCK_2027.gameweeks.find((one) => one.number === 3)!.deadline);
  /** Week 3's opener, Wednesday 13 January, and its last series, Sunday 17 January 19:00 KST. */
  const OPENER = WEEK_3 + BEFORE;
  const SUNDAY = Date.UTC(2027, 0, 17, 10);
  const MONDAY = Date.UTC(2027, 0, 18, 8);
  const week3 = (opener = OPENER, last = SUNDAY) => [
    { ...series("o", opener), teams: ["HLE", "KT"] },
    series("m", OPENER + 2 * MS_PER_DAY),
    { ...series("s", last), teams: ["DK", "BRO"] },
  ];
  const week4 = (first = FIRST) => [{ ...series("x", first), teams: ["NS", "BFX"] }, series("y", SECOND)];

  /** The season with weeks 3 and 4 listed, the clock the day before week 3's deadline. */
  async function listed() {
    vi.setSystemTime(WEEK_3 - MS_PER_DAY);
    const t = await unlisted();
    await list(t, ...week3(), ...week4());
    return t;
  }
  const deadlines = async (t: Test) => [await deadlineOf(t, 3), await deadlineOf(t, 4)];

  test("week 3's last series put back to Monday opens week 4, and restored to Sunday counts in week 3 again", async () => {
    const t = await listed();
    await list(t, ...week3(OPENER, MONDAY), ...week4());
    expect(await deadlines(t)).toEqual([WEEK_3, MONDAY - BEFORE]);
    await list(t, ...week3(), ...week4());
    expect(await deadlines(t)).toEqual([WEEK_3, DEADLINE]);
    expect((await seriesOfTeam(t, "DK")).get(3)).toBe(1);
  });

  test("week 3's opener put back to Monday and restored to Wednesday opens week 3 again", async () => {
    const t = await listed();
    await list(t, ...week3(MONDAY), ...week4());
    expect(await deadlines(t)).toEqual([OPENER + 2 * MS_PER_DAY - BEFORE, MONDAY - BEFORE]);
    await list(t, ...week3(), ...week4());
    expect(await deadlines(t)).toEqual([WEEK_3, DEADLINE]);
    expect((await seriesOfTeam(t, "HLE")).get(3)).toBe(1);
  });

  test("Sunday's last slot swapped with Wednesday's opener in one read leaves both deadlines", async () => {
    const t = await listed();
    await list(t, ...week3(OPENER, FIRST), ...week4(SUNDAY));
    expect(await deadlines(t)).toEqual([WEEK_3, DEADLINE]);
    const [dkIn, nsIn] = [await seriesOfTeam(t, "DK"), await seriesOfTeam(t, "NS")];
    expect([dkIn.get(3), dkIn.get(4), nsIn.get(3), nsIn.get(4)]).toEqual([0, 1, 1, 0]);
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

  test("a new deadline already gone still goes before the week's first series, so it counts in its week (#1313)", () => {
    const at = 7 * MS_PER_DAY - 5 * MS_PER_MINUTE;
    const moved = [{ matchId: "a", listedAt: week2First, from: week2First, to: 7 * MS_PER_DAY }];
    expect(movedDeadlines(gameweeks, [{ matchId: "a", startsAt: 7 * MS_PER_DAY }], moved, MINUTES, LCK_WEEK, at)).toEqual([{ number: 2, deadline: 7 * MS_PER_DAY - BEFORE }]);
  });

  test("a series moved into the week before's play is that week's, and its own week opens with its next series", () => {
    const starts = [
      { matchId: "x", startsAt: 5 * MS_PER_DAY },
      { matchId: "a", startsAt: 4 * MS_PER_DAY },
      { matchId: "b", startsAt: 8 * MS_PER_DAY },
    ];
    const moved = [{ matchId: "a", listedAt: week2First, from: week2First, to: 4 * MS_PER_DAY }];
    expect(movedDeadlines(gameweeks, starts, moved, MINUTES, LCK_WEEK, MS_PER_DAY)).toEqual([{ number: 2, deadline: 8 * MS_PER_DAY - BEFORE }]);
  });

  test("a series postponed into the next week, before its first, opens that week (spec/10: HLE v KT)", () => {
    const starts = [
      { matchId: "a", startsAt: 13 * MS_PER_DAY },
      { matchId: "b", startsAt: 9 * MS_PER_DAY },
      { matchId: "c", startsAt: 14 * MS_PER_DAY + 2 * MS_PER_HOUR },
    ];
    const moved = [{ matchId: "a", listedAt: week2First, from: week2First, to: 14 * MS_PER_DAY + MS_PER_HOUR }];
    starts[0]!.startsAt = moved[0]!.to;
    expect(movedDeadlines(gameweeks, starts, moved, MINUTES, LCK_WEEK, MS_PER_DAY)).toEqual([
      { number: 2, deadline: 9 * MS_PER_DAY - BEFORE },
      { number: 3, deadline: 14 * MS_PER_DAY + MS_PER_HOUR - BEFORE },
    ]);
  });

  test("a week left with no series keeps its deadline, and the week it moves to opens with it", () => {
    const moved = [{ matchId: "a", listedAt: week2First, from: week2First, to: 15 * MS_PER_DAY }];
    const changed = movedDeadlines(gameweeks, [{ matchId: "a", startsAt: 15 * MS_PER_DAY }], moved, MINUTES, LCK_WEEK, MS_PER_DAY);
    expect(changed).toEqual([{ number: 3, deadline: 15 * MS_PER_DAY - BEFORE }]);
  });
});
