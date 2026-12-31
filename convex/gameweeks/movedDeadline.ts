// A week's deadline follows its first series (spec/10, Gameweeks; Craig, 8 Dec 2026): when the league
// moves a series, each week whose first series that changes gets its deadline again, the season's
// `deadlineMinutesBefore` before the week's first start, unless the deadline has already passed. Saves
// made before the read stand: nothing here touches a squad. A series first read already moved
// earlier counts too (`earlierFirsts`), and a season loaded again keeps a move by its `movedFrom`.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf } from "./gameweek";
import { MS_PER_MINUTE } from "../../shared/time";
import { weekStart, zoneDate } from "../../shared/zone";

/** A series the schedule page moved: its id, the start it was first listed at, and its start before and after. */
export interface MovedSeries {
  matchId: string;
  listedAt: number;
  from: number;
  to: number;
}

/** A series' start as stored, the moved ones already at their new start. */
export interface SeriesStart {
  matchId: string;
  startsAt: number;
}

/** A competition's calendar: its time zone and the day its week starts, unset where it names none. */
export type WeekCalendar = Pick<Doc<"competitions">, "timeZone" | "weekStartsOn">;

/** Each gameweek whose deadline the moves change, with its new deadline, in the order they were changed.
 *  A series stays in its own week, the one the season file's deadlines (`movedFrom` once moved) put the
 *  start it was first listed at in, one listed on a week's opening day before its deadline that week's as
 *  `earlierFirsts` takes it, so one moved twice, or moved far and back, keeps its week (#1301), but where it moves into another's window, so the week's points follow it (spec/10,
 *  Gameweeks: a series counts in the gameweek it is played), and one moved back is its own week's again.
 *  One moved earlier than its week's deadline still opens that week while its new deadline falls after
 *  every series of the week before, those moved in the same read judged at their old start too, so a
 *  swap of slots moves no deadline, but for those moving into that week with it; one moved further is
 *  the week before's. One put back, or brought forward, to a day in the calendar week another week opens
 *  in, before its deadline, opens that week on the same terms (spec/10: HLE v KT put back to week 4's
 *  Monday counts in week 4); with no `weekStartsOn` it stays. A week left with no series keeps
 *  its deadline. A new deadline already gone still goes `minutesBefore` before the week's first series, so
 *  one moved earlier and read only after it starts counts in its week, and the week before doesn't wait
 *  for it (#1313): saves are stored by gameweek, so those made before the read stand. */
export function movedDeadlines(
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline" | "movedFrom">[],
  starts: readonly SeriesStart[],
  moves: readonly MovedSeries[],
  minutesBefore: number,
  { timeZone, weekStartsOn }: WeekCalendar,
  at: number,
): { number: number; deadline: number }[] {
  const weeks = [...gameweeks].sort((a, b) => a.number - b.number);
  const deadlines = weeks.map(({ number, deadline }) => ({ number, deadline }));
  const fileDeadlines = weeks.map(({ deadline, movedFrom }) => movedFrom ?? deadline);
  const beforeMs = minutesBefore * MS_PER_MINUTE;
  const indexIn = (ends: readonly number[], startsAt: number) => ends.filter((deadline) => deadline <= startsAt).length - 1;
  /** The index of the week whose window holds `startsAt`, by the deadlines as they stand; -1 before the first. */
  const weekAt = (startsAt: number) => indexIn(deadlines.map(({ deadline }) => deadline), startsAt);
  /** The index of the week the season file's deadlines put a first listed start in, or whose opening day
   *  it is on: a moved series' own week. */
  const ownWeekAt = (listedAt: number) => {
    const day = zoneDate(listedAt, timeZone);
    return fileDeadlines.filter((deadline) => deadline <= listedAt || openingDay(deadline, beforeMs, timeZone) === day).length - 1;
  };
  /** The index of another week than its own a series first listed at `listedAt` moves into, or -1: `to`
   *  is before that week's deadline but in the calendar week it opens in, by the competition's own clock.
   *  Put back from an earlier week, or brought forward from a later one (#1313). */
  const movedInto = (listedAt: number, to: number) => {
    const week = weekAt(to) + 1;
    const next = deadlines[week];
    const own = ownWeekAt(listedAt);
    if (own < 0 || week === own || next === undefined || weekStartsOn === undefined) return -1;
    return weekStart(to, timeZone, weekStartsOn) === weekStart(next.deadline + beforeMs, timeZone, weekStartsOn) ? week : -1;
  };
  const changed = new Map<number, number>();
  for (const { matchId, listedAt, from, to } of moves) {
    const others = starts.filter((one) => one.matchId !== matchId);
    const startsIn = (week: number) => others.filter(({ startsAt }) => weekAt(startsAt) === week).map(({ startsAt }) => startsAt);
    const was = ownWeekAt(listedAt);
    const into = movedInto(listedAt, to);
    const moved = moves.filter((one) => one.matchId !== matchId);
    /** Whether `to`, its new deadline after the rest of the week before `week`, opens `week`. Those moved in
     *  this read that are `week`'s own, or move into it, are judged with it, so the order of the moves makes
     *  no difference (#1313); the other moves count at their old start too, so two series swapping slots
     *  move nothing (#1209). */
    const opens = (week: number) => {
      const joins = new Set(moved.filter((one) => ownWeekAt(one.listedAt) === week || movedInto(one.listedAt, one.to) === week).map((one) => one.matchId));
      const oldStarts = moved.filter((one) => !joins.has(one.matchId)).map((one) => one.from);
      const rest = [...others.filter((one) => !joins.has(one.matchId)).map(({ startsAt }) => startsAt), ...oldStarts].filter((startsAt) => weekAt(startsAt) === week - 1);
      return week === 0 || Math.max(deadlines[week - 1]!.deadline, ...rest) < to - beforeMs;
    };
    const next = deadlines[was + 1];
    const goes = into >= 0 && opens(into);
    const stays = !goes && was >= 0 && to < (next?.deadline ?? Number.POSITIVE_INFINITY) && (to >= deadlines[was]!.deadline || opens(was));
    const now = goes ? into : stays ? was : weekAt(to);
    // The week it counted in until now, by the deadlines as they stand, and the week it counts in now, in order.
    for (const week of [...new Set([weekAt(from), now])].sort((a, b) => a - b)) {
      if (week < 0 || deadlinePassed(deadlines[week]!.deadline, at)) continue;
      const firsts = [...startsIn(week), ...(week === now ? [to] : [])];
      if (firsts.length === 0) continue;
      // Even when the read comes after it, so a series that opens the week counts in it (#1313).
      const deadline = Math.min(...firsts) - beforeMs;
      if (deadline === deadlines[week]!.deadline) continue;
      deadlines[week]!.deadline = deadline;
      changed.set(deadlines[week]!.number, deadline);
    }
  }
  return [...changed].map(([number, deadline]) => ({ number, deadline }));
}

/** The moves' new deadlines stored on the season's gameweeks. A season with no `deadlineMinutesBefore`
 *  keeps its deadlines. */
export async function followMovedSeries(ctx: MutationCtx, competition: Doc<"competitions">, season: Doc<"seasons">, moves: readonly MovedSeries[], at: number) {
  const minutesBefore = season.settings.deadlineMinutesBefore;
  if (moves.length === 0 || minutesBefore === undefined) return;
  const gameweeks = await gameweeksOf(ctx, season._id);
  const starts = await seriesStarts(ctx, season._id);
  await storeMoved(ctx, gameweeks, movedDeadlines(gameweeks, starts, moves, minutesBefore, competition, at));
}

/** Each gameweek a newly listed series opens earlier than its deadline allows for, with its new deadline.
 *  The series has no earlier start to say which week was its own, so only one on the very day the week
 *  opens, by the competition's own clock, is taken as that week's: on a day before, it may be the last of
 *  the week before. One later than the week's first start moves nothing, as the first may not be listed yet. */
export function earlierFirsts(
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline">[],
  starts: readonly SeriesStart[],
  minutesBefore: number,
  timeZone: string,
  at: number,
): { number: number; deadline: number }[] {
  const beforeMs = minutesBefore * MS_PER_MINUTE;
  return gameweeks.flatMap(({ number, deadline }) => {
    const opens = openingDay(deadline, beforeMs, timeZone);
    const first = Math.min(...starts.filter(({ startsAt }) => zoneDate(startsAt, timeZone) === opens).map(({ startsAt }) => startsAt));
    // Never before now, so a deadline already passed stays too.
    const earlier = Math.max(first - beforeMs, at);
    return earlier < deadline ? [{ number, deadline: earlier }] : [];
  });
}

/** The day a week with `deadline` opens, its first series `beforeMs` after it, by the competition's own clock. */
const openingDay = (deadline: number, beforeMs: number, timeZone: string) => zoneDate(deadline + beforeMs, timeZone);

/** The newly listed series' earlier deadlines stored on `gameweeks`. A season with no
 *  `deadlineMinutesBefore` keeps its deadlines. */
export async function followFirstReads(
  ctx: MutationCtx,
  gameweeks: readonly Doc<"gameweeks">[],
  starts: readonly SeriesStart[],
  minutesBefore: number | undefined,
  timeZone: string,
  at: number,
) {
  if (minutesBefore === undefined) return;
  await storeMoved(ctx, gameweeks, earlierFirsts(gameweeks, starts, minutesBefore, timeZone, at));
}

/** Each moved deadline stored, with the season file's own the first time it moves off it. */
async function storeMoved(ctx: MutationCtx, gameweeks: readonly Doc<"gameweeks">[], moved: readonly { number: number; deadline: number }[]) {
  for (const { number, deadline } of moved) {
    const week = gameweeks.find((one) => one.number === number)!;
    await ctx.db.patch(week._id, { deadline, movedFrom: week.movedFrom ?? week.deadline });
  }
}

/** Every start the league page has listed for the season, but for a series moved with a game played: it
 *  counts in game 1's week wherever it resumes (`playedFrom`, #1270), so it neither holds another back
 *  from the next week nor is any week's first start (#1265). */
export async function seriesStarts(ctx: MutationCtx, season: Id<"seasons">): Promise<SeriesStart[]> {
  const rows = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season)).collect();
  return rows.filter(({ playedFrom }) => playedFrom === undefined).map(({ matchId, startsAt }) => ({ matchId, startsAt }));
}
