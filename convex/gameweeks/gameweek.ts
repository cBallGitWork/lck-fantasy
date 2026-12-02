// A season's gameweeks as stored (docs/data-model.md, Gameweeks): every read of a gameweek row, and
// when its deadline has passed. Each place that needs a gameweek reads it here.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/** A season's gameweeks in number order. */
export function gameweeksOf(ctx: QueryCtx, season: Id<"seasons">): Promise<Doc<"gameweeks">[]> {
  return ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect();
}

/** A season's gameweek by its number; null when it has none. */
export function findGameweek(ctx: QueryCtx, season: Id<"seasons">, number: number): Promise<Doc<"gameweeks"> | null> {
  return ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", number)).unique();
}

/** A season's gameweek by its number; one that isn't stored is a broken call, said so. */
export async function gameweekOf(ctx: QueryCtx, season: Id<"seasons">, number: number): Promise<Doc<"gameweeks">> {
  const gameweek = await findGameweek(ctx, season, number);
  if (gameweek === null) throw new Error(`No gameweek ${number} in season ${season}.`);
  return gameweek;
}

/** The gameweek after `gameweek` in its season; null after the season's last. */
export const nextGameweek = (ctx: QueryCtx, { season, number }: Doc<"gameweeks">): Promise<Doc<"gameweeks"> | null> =>
  findGameweek(ctx, season, number + 1);

/** Whether a deadline has passed at `now`: from that moment a gameweek's squads are fixed and its
 *  picks are shown (spec/08). */
export function deadlinePassed(deadline: number, now: number): boolean {
  return now >= deadline;
}
