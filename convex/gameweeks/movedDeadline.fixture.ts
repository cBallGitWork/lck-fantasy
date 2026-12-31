// The moved-deadline tests' season, clock and series (spec/10-season-and-gameweeks.md, Gameweeks).
import { convexTest } from "convex-test";
import { afterEach, beforeEach, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules, noNetwork } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import type { ScheduledSeries } from "../feeds/schedulePage";
import { inFinalGameweek } from "./gameweek";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

export const MINUTES = LCK_2027.settings.deadlineMinutesBefore!;
/** The LCK's calendar: Korean time, its weeks from Monday. */
export const LCK_WEEK = LCK_2027.competition;
export const BEFORE = MINUTES * MS_PER_MINUTE;
/** Gameweek 4's deadline in data/lck, 15 minutes before its first series. */
export const DEADLINE = Date.parse(LCK_2027.gameweeks.find((one) => one.number === 4)!.deadline);
export const FIRST = DEADLINE + BEFORE;
export const SECOND = FIRST + 3 * MS_PER_HOUR;

/** Friday 15 January 2027, 17:00 KST, in gameweek 3, and the Monday HLE v KT is put back to, before
 *  gameweek 4's Wednesday deadline (spec/10:87-89). */
export const FRIDAY = Date.UTC(2027, 0, 15, 8);
export const MONDAY = Date.UTC(2027, 0, 18, 8);
/** A night's second series, 19:30 to its first's 17:00. */
export const LATER = 2.5 * MS_PER_HOUR;

export const series = (matchId: string, startsAt: number): ScheduledSeries => ({
  matchId,
  teams: ["T1", "GEN"],
  startsAt,
  over: false,
  games: [{ esportsGameId: `${matchId}-1`, number: 1 }],
});

/** Each test's clock a day before gameweek 4's deadline, with no network. */
export function fakeClock() {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(DEADLINE - MS_PER_DAY);
    vi.stubGlobal("fetch", noNetwork);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
}

/** The season stored, no series listed yet. */
export async function unlisted() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  return t;
}
export type Test = Awaited<ReturnType<typeof unlisted>>;

export const list = (t: Test, ...listed: ScheduledSeries[]) => t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: listed });

export const deadlineOf = async (t: Test, number: number) =>
  (await t.run((ctx) => ctx.db.query("gameweeks").collect())).find((one) => one.number === number)!.deadline;

/** Whether a game started at `at` falls in a final LCK gameweek, so the loader refuses it (convex/feeds/keptGames.ts). */
export const inFinalWeek = (t: Test, at: number) =>
  t.run(async (ctx) => {
    const competition = await ctx.db.query("competitions").withIndex("by_name", (q) => q.eq("name", LCK_WEEK.name)).unique();
    return (await inFinalGameweek(ctx, competition!._id))(at);
  });

/** Each gameweek's listed series with `team` in it, by number, counted in its window from its deadline to the next's,
 *  one with a game played by its kept game 1 start (`playedFrom`, #1270), as listedSeries.ts counts it. */
export async function seriesOfTeam(t: Test, team: string): Promise<Map<number, number>> {
  const weeks = (await t.run((ctx) => ctx.db.query("gameweeks").collect())).sort((a, b) => a.number - b.number);
  const listed = await t.run((ctx) => ctx.db.query("scheduledSeries").collect());
  const theirs = listed.filter(({ teams }) => teams?.includes(team)).map(({ startsAt, playedFrom }) => playedFrom ?? startsAt);
  return new Map(
    weeks.map(({ number, deadline }, i) => {
      const until = weeks[i + 1]?.deadline ?? Number.POSITIVE_INFINITY;
      return [number, theirs.filter((startsAt) => startsAt >= deadline && startsAt < until).length];
    }),
  );
}
