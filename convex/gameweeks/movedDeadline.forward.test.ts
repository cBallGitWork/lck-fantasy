// spec/10-season-and-gameweeks.md:94-96: a week's deadline moves with its first series, and :87-91: a
// series counts in the week it is played, and every series counts. Several moves in one read give the
// same deadlines and weeks as the same moves read one at a time, and a series brought forward past a
// whole week opens the week whose calendar week it lands in, as does an opener moved earlier and read
// only after it starts (#1313). The issue's weeks are data/lck's
// one later: its week 3 opening on Wednesday 20 January is week 4 here.
import { describe, expect, test, vi } from "vitest";
import { LCK_2027 } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { listedInWeek } from "./listedSeries";
import { BEFORE, deadlineOf, DEADLINE, fakeClock, FIRST, FRIDAY, inFinalWeek, LATER, LCK_WEEK, list, MONDAY, series, seriesOfTeam, type Test, unlisted } from "./movedDeadline.fixture";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

fakeClock();

const WEEK_3 = Date.parse(LCK_2027.gameweeks.find((one) => one.number === 3)!.deadline);
/** Week 3's opener, Wednesday 13 January at 17:00 in Korea, and its last series, Sunday 17 January. */
const WEEK_3_OPENER = WEEK_3 + BEFORE;
const SUNDAY = Date.UTC(2027, 0, 17, 10);
/** Tuesday 19 January, the day before week 4's opener, and Thursday 21 January, both at 17:00 in Korea. */
const TUESDAY = FIRST - MS_PER_DAY;
const THURSDAY = FIRST + MS_PER_DAY;

const team = (matchId: string, startsAt: number, teams: string[]) => ({ ...series(matchId, startsAt), teams });
const week3 = [team("o", WEEK_3_OPENER, ["NS", "BFX"]), team("s", SUNDAY, ["KRX", "BRO"])];

describe("week 4's opening night, HLE v KT at 17:00 and T1 v BRO at 19:30, moved in one read", () => {
  const night = (hleKt: number, t1Bro: number) => [team("a", hleKt, ["HLE", "KT"]), team("b", t1Bro, ["T1", "BRO"]), team("c", THURSDAY, ["GEN", "DNS"])];

  /** The season with weeks 3 and 4 listed, week 3 final as data/lck has it, the clock three days before week 4's deadline. */
  async function listed() {
    vi.setSystemTime(DEADLINE - 3 * MS_PER_DAY);
    const t = await unlisted();
    await list(t, ...week3, ...night(FIRST, FIRST + LATER));
    return t;
  }

  /** Week 4's deadline once the night moves, and whether HLE and T1 each have one series there. */
  async function moved(t: Test, hleKt: number, t1Bro: number) {
    await list(t, ...week3, ...night(hleKt, t1Bro));
    const [hleIn, t1In] = [await seriesOfTeam(t, "HLE"), await seriesOfTeam(t, "T1")];
    return { deadline: await deadlineOf(t, 4), inWeek4: [hleIn.get(4), t1In.get(4)] };
  }

  test("a day earlier gives a Tuesday 16:45 deadline, with both series in week 4 and none refused", async () => {
    const t = await listed();
    expect(await moved(t, TUESDAY, TUESDAY + LATER)).toEqual({ deadline: TUESDAY - BEFORE, inWeek4: [1, 1] });
    expect([await inFinalWeek(t, TUESDAY), await inFinalWeek(t, TUESDAY + LATER)]).toEqual([false, false]);
  });

  test("three hours earlier gives a 13:45 deadline", async () => {
    const t = await listed();
    const earlier = FIRST - 3 * MS_PER_HOUR;
    expect(await moved(t, earlier, earlier + LATER)).toEqual({ deadline: earlier - BEFORE, inWeek4: [1, 1] });
  });

  test("one to Monday and one to Tuesday gives a Monday 16:45 deadline", async () => {
    const t = await listed();
    expect(await moved(t, TUESDAY, MONDAY)).toEqual({ deadline: MONDAY - BEFORE, inWeek4: [1, 1] });
  });

  test("gives the same deadline as the same moves read one at a time", async () => {
    const t = await listed();
    await list(t, ...week3, ...night(TUESDAY, FIRST + LATER));
    expect(await moved(t, TUESDAY, TUESDAY + LATER)).toEqual({ deadline: TUESDAY - BEFORE, inWeek4: [1, 1] });
  });
});

describe("HLE v KT put back from week 3's Friday to Monday, in the read that moves week 4's opener two hours earlier", () => {
  test("gives a Monday 16:45 deadline, with HLE v KT in week 4, whichever move is read first", async () => {
    for (const order of [1, -1]) {
      vi.setSystemTime(FRIDAY - MS_PER_DAY);
      const t = await unlisted();
      const week = (hleKt: number, opener: number) => [...week3, team("h", hleKt, ["HLE", "KT"]), team("x", opener, ["T1", "DK"])];
      await list(t, ...week(FRIDAY, FIRST));
      const moves = week(MONDAY, FIRST - 2 * MS_PER_HOUR);
      await list(t, ...(order === 1 ? moves : moves.reverse()));
      expect(await deadlineOf(t, 4)).toBe(MONDAY - BEFORE);
      const hleIn = await seriesOfTeam(t, "HLE");
      expect([hleIn.get(3), hleIn.get(4)]).toEqual([0, 1]);
    }
  });
});

describe("a series brought forward past a whole week, into the free days before the week before's opener", () => {
  test("T1 v KT from week 4's Wednesday to Monday 11 January opens week 3, its games stored", async () => {
    const monday11 = Date.UTC(2027, 0, 11, 8);
    vi.setSystemTime(monday11 - MS_PER_DAY);
    const t = await unlisted();
    await t.run(async (ctx) => {
      const week = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === 3)!;
      await ctx.db.patch(week._id, { state: "toCome" });
    });
    const week2Sunday = team("w", Date.UTC(2027, 0, 10, 10), ["GEN", "DNS"]);
    await list(t, week2Sunday, ...week3, team("a", FIRST, ["T1", "KT"]));
    await list(t, week2Sunday, ...week3, team("a", monday11, ["T1", "KT"]));
    expect(await deadlineOf(t, 3)).toBe(monday11 - BEFORE);
    expect(await inFinalWeek(t, monday11)).toBe(false);
    const t1In = await seriesOfTeam(t, "T1");
    expect([t1In.get(2), t1In.get(3), t1In.get(4)]).toEqual([0, 1, 0]);
  });

  test("KT v NS from Thursday 21 to Friday 15, then to Wednesday 13 at 15:00, before week 3's 17:00 opener, opens week 3 at 14:45", async () => {
    vi.setSystemTime(WEEK_3 - 2 * MS_PER_DAY);
    const t = await unlisted();
    const ktNs = (startsAt: number) => team("k", startsAt, ["KT", "NS"]);
    const rest = [team("o", WEEK_3_OPENER, ["DK", "BFX"]), week3[1]!, team("x", FIRST, ["HLE", "GEN"])];
    await list(t, ...rest, ktNs(THURSDAY));
    await list(t, ...rest, ktNs(FRIDAY));
    await list(t, ...rest, ktNs(WEEK_3_OPENER - 2 * MS_PER_HOUR));
    expect(await deadlineOf(t, 3)).toBe(WEEK_3 - 2 * MS_PER_HOUR);
    const ktIn = await seriesOfTeam(t, "KT");
    expect([ktIn.get(2), ktIn.get(3)]).toEqual([0, 1]);
  });
});

describe("week 4's opener, DK v NS, brought forward from 17:00 to 16:00 and read only at 16:12", () => {
  const READ = FIRST - 48 * MS_PER_MINUTE;
  const opener = (startsAt: number) => [team("d", startsAt, ["DK", "NS"]), team("c", THURSDAY, ["GEN", "DNS"])];

  /** Weeks 3 and 4 listed a day before week 4's deadline, then the move read at 16:12; week 3 still open when `open`. */
  async function readLate(open: boolean) {
    const t = await unlisted();
    if (open) {
      await t.run(async (ctx) => {
        const week = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === 3)!;
        await ctx.db.patch(week._id, { state: "toCome" });
      });
    }
    await list(t, ...week3, ...opener(FIRST));
    vi.setSystemTime(READ);
    await list(t, ...week3, ...opener(FIRST - MS_PER_HOUR));
    return t;
  }

  test("game 1 at 16:05, week 3 final: the deadline is 15:45, and DK v NS counts in week 4, its games not refused", async () => {
    const t = await readLate(false);
    expect(await deadlineOf(t, 4)).toBe(DEADLINE - MS_PER_HOUR);
    expect(await inFinalWeek(t, FIRST - 55 * MS_PER_MINUTE)).toBe(false);
    const dkIn = await seriesOfTeam(t, "DK");
    expect([dkIn.get(3), dkIn.get(4)]).toEqual([0, 1]);
  });

  test("game 1 at 16:14, week 3 open: week 3 doesn't wait for DK v NS, which counts in week 4", async () => {
    const t = await readLate(true);
    const waitsFor = await t.run(async (ctx) => {
      const weeks = (await ctx.db.query("gameweeks").collect()).sort((a, b) => a.number - b.number);
      const codes = await teamCodesOf(ctx, LCK_WEEK.name);
      return (await listedInWeek(ctx, weeks[2]!, weeks[3]!, codes)).inWeek.map(({ teams }) => teams.join(" v "));
    });
    expect(waitsFor).not.toContain("DK v NS");
    const dkIn = await seriesOfTeam(t, "DK");
    expect([dkIn.get(3), dkIn.get(4)]).toEqual([0, 1]);
  });
});
