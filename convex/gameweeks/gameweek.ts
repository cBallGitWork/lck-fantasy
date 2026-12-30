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
  return stored(await findGameweek(ctx, season, number), season, number);
}

/** `gameweekOf` from the season's gameweeks already read. */
export const gameweekIn = <Gameweek extends Doc<"gameweeks">>(gameweeks: readonly Gameweek[], season: Id<"seasons">, number: number): Gameweek =>
  stored(gameweeks.find((one) => one.number === number), season, number);

function stored<Gameweek extends Doc<"gameweeks">>(gameweek: Gameweek | null | undefined, season: Id<"seasons">, number: number): Gameweek {
  if (!gameweek) throw new Error(`No gameweek ${number} in season ${season}.`);
  return gameweek;
}

/** A gameweek as far as which split it is in. */
export type SplitWeek = Pick<Doc<"gameweeks">, "number" | "split">;

/** The first gameweek of `gameweek`'s split. */
export function splitStart(gameweeks: readonly SplitWeek[], gameweek: number): number {
  const { split } = gameweeks.find((one) => one.number === gameweek)!;
  return Math.min(...gameweeks.filter((one) => one.split === split).map((one) => one.number));
}

/** The gameweek after `gameweek` in its season; null after the season's last. */
export const nextGameweek = (ctx: QueryCtx, { season, number }: Doc<"gameweeks">): Promise<Doc<"gameweeks"> | null> =>
  findGameweek(ctx, season, number + 1);

/** The stages of `gameweek`'s split with no weeks stored, when it is the season's last stored week: such as the LEC's
 *  play-offs, added once their dates are out (spec/10), so it isn't the split's end yet (#1198). Empty otherwise. */
export function stagesToLoad(
  { stages = [] }: Pick<Doc<"seasons">, "stages">,
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "split" | "stage">[],
  { number, split }: SplitWeek,
): string[] {
  if (gameweeks.some((one) => one.number > number)) return [];
  const loaded = new Set(gameweeks.filter((one) => one.split === split).map((one) => one.stage));
  return stages.filter((stage) => stage.split === split && !loaded.has(stage.name)).map((stage) => stage.name);
}

/** Whether `gameweek`'s split has ended with it: it is final, the next stored week is in another split or there is
 *  none, and no stage of its split is still to load (#1221). A buff left unplayed then is lost (spec/06, How many, and when). */
export function splitEnded(
  season: Pick<Doc<"seasons">, "stages">,
  gameweeks: readonly Pick<Doc<"gameweeks">, "number" | "split" | "stage">[],
  gameweek: SplitWeek & Pick<Doc<"gameweeks">, "state">,
): boolean {
  const after = gameweeks.find((one) => one.number === gameweek.number + 1);
  return gameweek.state === "final" && after?.split !== gameweek.split && stagesToLoad(season, gameweeks, gameweek).length === 0;
}

/** When a gameweek ends, from the one after it: at that one's deadline, or never for the season's last. */
export const endOf = (next: Pick<Doc<"gameweeks">, "deadline"> | null | undefined): number => next?.deadline ?? Number.POSITIVE_INFINITY;

/** Whether an instant falls in one of a competition's final gameweeks, from its deadline to its
 *  next, a season's last to the next season's first, so a finished season never holds up the one after:
 *  a game played then is kept as it stood, so the week's points never move (spec/10, spec/11, Final;
 *  Craig, 8 Dec 2026). Every season's gameweeks are read once, for a whole load. */
export async function inFinalGameweek(ctx: QueryCtx, competition: Id<"competitions">): Promise<(at: number) => boolean> {
  const seasons = await ctx.db.query("seasons").withIndex("by_competition", (q) => q.eq("competition", competition)).collect();
  const gameweeks = (await Promise.all(seasons.map((season) => gameweeksOf(ctx, season._id)))).flat().sort((a, b) => a.deadline - b.deadline);
  const windows = gameweeks.map((gameweek, i) => ({ state: gameweek.state, from: gameweek.deadline, to: endOf(gameweeks[i + 1]) })).filter(({ state }) => state === "final");
  return (at) => windows.some(({ from, to }) => at >= from && at < to);
}

/** The gameweek open at `now`: the first, in number order, whose deadline is still to come. Undefined
 *  once every one has passed. */
export const openGameweek = <Gameweek extends { deadline: number }>(gameweeks: readonly Gameweek[], now: number): Gameweek | undefined =>
  gameweeks.find((gameweek) => !deadlinePassed(gameweek.deadline, now));

/** The latest gameweek, in number order, whose deadline has passed at `now`. Undefined before the first's. */
export const latestPassed = <Gameweek extends { deadline: number }>(gameweeks: readonly Gameweek[], now: number): Gameweek | undefined =>
  gameweeks.filter((gameweek) => deadlinePassed(gameweek.deadline, now)).at(-1);

/** The latest final gameweek, in number order. Undefined before any is final. */
export const lastFinal = <Gameweek extends { state: Doc<"gameweeks">["state"] }>(gameweeks: readonly Gameweek[]): Gameweek | undefined =>
  gameweeks.filter((gameweek) => gameweek.state === "final").at(-1);

/** Whether a deadline has passed at `now`: from that moment a gameweek's squads are fixed and its
 *  picks are shown (spec/08). */
export function deadlinePassed(deadline: number, now: number): boolean {
  return now >= deadline;
}
