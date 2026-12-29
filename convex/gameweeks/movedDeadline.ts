// A week's deadline follows its first series (spec/10, Gameweeks; Craig, 8 Dec 2026): when the league
// moves a series, each week whose first series that changes gets its deadline again, the season's
// `deadlineMinutesBefore` before the week's first start, unless the deadline has already passed. Saves
// made before the new deadline stand: nothing here touches a squad. A series first read already moved
// earlier counts too (`earlierFirsts`), and a season loaded again keeps a move by its `movedFrom`.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf } from "./gameweek";
import { MS_PER_MINUTE } from "../../shared/time";
import { weekStart, zoneDate } from "../../shared/zone";

/** A series the schedule page moved: its id and its start before and after. */
export interface MovedSeries {
  matchId: string;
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
 *  A series stays in its week but where it moves into another's window, so the week's points follow it
 *  (spec/10, Gameweeks: a series counts in the gameweek it is played). One moved earlier than its week's
 *  deadline still opens that week while its new deadline falls after every series of the week before;
 *  one moved further is the week before's. One put back to a day in the calendar week the next week
 *  opens in, before its deadline, opens that week while its new deadline falls after every other series
 *  of its own but those put back with it (spec/10: HLE v KT put back to week 4's Monday counts in week 4);
 *  with no `weekStartsOn` it stays. A week left with no series keeps its deadline, and a new deadline
 *  already gone is now, so no save is undone. */
export function movedDeadlines(
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline">[],
  starts: readonly SeriesStart[],
  moves: readonly MovedSeries[],
  minutesBefore: number,
  { timeZone, weekStartsOn }: WeekCalendar,
  at: number,
): { number: number; deadline: number }[] {
  const deadlines = [...gameweeks].sort((a, b) => a.number - b.number).map(({ number, deadline }) => ({ number, deadline }));
  const beforeMs = minutesBefore * MS_PER_MINUTE;
  /** The index of the week whose window holds `startsAt`; -1 before the first deadline. */
  const weekAt = (startsAt: number) => deadlines.filter(({ deadline }) => deadline <= startsAt).length - 1;
  /** Whether `to`, moved from the week at index `was`, is still in that week's window but falls in the
   *  calendar week the next week opens in, by the competition's own clock. */
  const putBackDay = (was: number, to: number) => {
    const next = deadlines[was + 1];
    return (
      was >= 0 &&
      next !== undefined &&
      weekStartsOn !== undefined &&
      weekAt(to) === was &&
      weekStart(to, timeZone, weekStartsOn) === weekStart(next.deadline + beforeMs, timeZone, weekStartsOn)
    );
  };
  const changed = new Map<number, number>();
  for (const { matchId, from, to } of moves) {
    const others = starts.filter((one) => one.matchId !== matchId);
    const startsIn = (week: number) => others.filter(({ startsAt }) => weekAt(startsAt) === week).map(({ startsAt }) => startsAt);
    const was = weekAt(from);
    // The rest of a night put back with it is judged with it, so the order of the moves makes no difference.
    const putBackWith = new Set(moves.filter((one) => one.matchId !== matchId && weekAt(one.from) === was && putBackDay(was, one.to)).map((one) => one.matchId));
    /** Whether `to`, its new deadline after the rest of the week before `week` but those put back with it, opens `week`. */
    const opens = (week: number) => {
      const rest = others.filter((one) => !putBackWith.has(one.matchId) && weekAt(one.startsAt) === week - 1).map(({ startsAt }) => startsAt);
      return week === 0 || Math.max(deadlines[week - 1]!.deadline, ...rest) < to - beforeMs;
    };
    const next = deadlines[was + 1];
    const putBack = putBackDay(was, to) && opens(was + 1);
    const stays = !putBack && was >= 0 && to < (next?.deadline ?? Number.POSITIVE_INFINITY) && (to >= deadlines[was]!.deadline || opens(was));
    const now = putBack ? was + 1 : stays ? was : weekAt(to);
    for (const week of new Set([was, now])) {
      if (week < 0 || deadlinePassed(deadlines[week]!.deadline, at)) continue;
      const firsts = [...startsIn(week), ...(week === now ? [to] : [])];
      if (firsts.length === 0) continue;
      const deadline = Math.max(Math.min(...firsts) - beforeMs, at);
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
    const opens = zoneDate(deadline + beforeMs, timeZone);
    const first = Math.min(...starts.filter(({ startsAt }) => zoneDate(startsAt, timeZone) === opens).map(({ startsAt }) => startsAt));
    // Never before now, so a deadline already passed stays too.
    const earlier = Math.max(first - beforeMs, at);
    return earlier < deadline ? [{ number, deadline: earlier }] : [];
  });
}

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

/** Every start the league page has listed for the season. */
export async function seriesStarts(ctx: MutationCtx, season: Id<"seasons">): Promise<SeriesStart[]> {
  const rows = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season)).collect();
  return rows.map(({ matchId, startsAt }) => ({ matchId, startsAt }));
}
