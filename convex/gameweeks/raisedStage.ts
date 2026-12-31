// The stage that raises a split's limits (spec/10, Knockouts): the first whose budget or team cap is higher than the
// stage's before it, such as the playoffs. Its season keeps which one is next or on, so a page's own reads can tell a
// manager of it once with nothing more read (spec/12, The playoffs pop-up; homeFacts.ts).
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { gameweeksOf } from "./gameweek";

type Season = Doc<"seasons">;
type Stage = NonNullable<Season["stages"]>[number];
type Week = Pick<Doc<"gameweeks">, "number" | "split" | "stage" | "state">;

/** A limit to compare: none at all is above any number. */
const height = (limit: number | null) => limit ?? Number.POSITIVE_INFINITY;

const isRaised = (stage: Stage, before: Stage) => height(stage.budget) > height(before.budget) || height(stage.teamCap) > height(before.teamCap);

/** The first stage of `split` to raise its limits and the one before it, by the split's gameweeks; null where none does,
 *  or its weeks aren't stored yet. */
export function raiseOf({ stages = [] }: Pick<Season, "stages">, gameweeks: readonly Week[], split: number): { stage: Stage; before: Stage; gameweek: number } | null {
  const weeks = gameweeks.filter((one) => one.split === split);
  const stageOf = (week: Week) => stages.find((stage) => stage.split === split && stage.name === week.stage);
  for (const [i, week] of weeks.entries()) {
    const stage = stageOf(week);
    const before = i === 0 ? undefined : stageOf(weeks[i - 1]!);
    if (stage && before && stage !== before && isRaised(stage, before)) return { stage, before, gameweek: week.number };
  }
  return null;
}

/** The raised stage next or on: its split's, once every gameweek before it is final and until its own last is. */
export function raisedStageOf(season: Pick<Season, "stages">, gameweeks: readonly Week[]): Season["raisedStage"] {
  const next = gameweeks.find((one) => one.state !== "final");
  const raise = next && raiseOf(season, gameweeks, next.split);
  return raise && next.stage === raise.stage.name ? { split: next.split, stage: raise.stage.name, gameweek: raise.gameweek } : undefined;
}

/** The season's raised stage kept, as a gameweek turns final or its file is loaded; written only when it changes. */
export async function keepRaisedStage(ctx: MutationCtx, seasonId: Id<"seasons">): Promise<void> {
  const season = await ctx.db.get(seasonId);
  if (season === null) throw new Error(`The raised stage's season ${seasonId} is gone.`);
  const now = raisedStageOf(season, await gameweeksOf(ctx, seasonId));
  const { raisedStage: kept } = season;
  if (kept?.split === now?.split && kept?.stage === now?.stage && kept?.gameweek === now?.gameweek) return;
  await ctx.db.patch(seasonId, { raisedStage: now });
}

/** Whether `entry` is still to be told of its season's raised stage: it joined before the stage's first week was the
 *  one to pick for, and hasn't been told this split. */
export const isRaiseDue = ({ raisedStage }: Pick<Season, "raisedStage">, entry: Pick<Doc<"entries">, "firstGameweek" | "raisedSeen">): boolean =>
  raisedStage !== undefined && entry.firstGameweek < raisedStage.gameweek && entry.raisedSeen !== raisedStage.split;
