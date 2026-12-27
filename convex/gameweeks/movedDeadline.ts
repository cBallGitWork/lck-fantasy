// A week's deadline follows its first series (spec/10, Gameweeks; Craig, 8 Dec 2026): when the league
// moves a series, each week whose first series that changes gets its deadline again, the season's
// `deadlineMinutesBefore` before the week's first start, unless the deadline has already passed. Saves
// made before the new deadline stand: nothing here touches a squad.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf } from "./gameweek";
import { MS_PER_MINUTE } from "../../shared/time";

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

/** Each gameweek whose deadline the moves change, with its new deadline, in the order they were changed.
 *  A series stays in its week but where it moves into another's window, so the week's points follow it
 *  (spec/10, Gameweeks: a series counts in the gameweek it is played). One moved earlier than its week's
 *  deadline still opens that week while its new deadline falls after every series of the week before;
 *  one moved further is the week before's. A week left with no series keeps its deadline, and a new
 *  deadline already gone is now, so no save is undone. */
export function movedDeadlines(
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "deadline">[],
  starts: readonly SeriesStart[],
  moves: readonly MovedSeries[],
  minutesBefore: number,
  at: number,
): { number: number; deadline: number }[] {
  const deadlines = [...gameweeks].sort((a, b) => a.number - b.number).map(({ number, deadline }) => ({ number, deadline }));
  const beforeMs = minutesBefore * MS_PER_MINUTE;
  /** The index of the week whose window holds `startsAt`; -1 before the first deadline. */
  const weekAt = (startsAt: number) => deadlines.filter(({ deadline }) => deadline <= startsAt).length - 1;
  const changed = new Map<number, number>();
  for (const { matchId, from, to } of moves) {
    const others = starts.filter((one) => one.matchId !== matchId);
    const startsIn = (week: number) => others.filter(({ startsAt }) => weekAt(startsAt) === week).map(({ startsAt }) => startsAt);
    const was = weekAt(from);
    const opensWas = (week: number) => week === 0 || Math.max(deadlines[week - 1]!.deadline, ...startsIn(week - 1)) < to - beforeMs;
    const stays = was >= 0 && to < (deadlines[was + 1]?.deadline ?? Number.POSITIVE_INFINITY) && (to >= deadlines[was]!.deadline || opensWas(was));
    const now = stays ? was : weekAt(to);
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
export async function followMovedSeries(ctx: MutationCtx, season: Doc<"seasons">, moves: readonly MovedSeries[], at: number) {
  const minutesBefore = season.settings.deadlineMinutesBefore;
  if (moves.length === 0 || minutesBefore === undefined) return;
  const gameweeks = await gameweeksOf(ctx, season._id);
  const starts = await seriesStarts(ctx, season._id);
  for (const { number, deadline } of movedDeadlines(gameweeks, starts, moves, minutesBefore, at)) {
    await ctx.db.patch(gameweeks.find((one) => one.number === number)!._id, { deadline });
  }
}

async function seriesStarts(ctx: MutationCtx, season: Id<"seasons">): Promise<SeriesStart[]> {
  const rows = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season)).collect();
  return rows.map(({ matchId, startsAt }) => ({ matchId, startsAt }));
}
