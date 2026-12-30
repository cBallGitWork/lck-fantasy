// Which of the file's games are kept as they stood: nothing the file sends moves a final week (Craig, 8 Dec 2026;
// #758), and a game is frozen by the week its series counts in, game 1's, not by its own date (#1271).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { inFinalGameweek } from "../gameweeks/gameweek";
import { keptGameOne } from "../gameweeks/listedSeries";
import { pairKey } from "../world/series";
import { competitionByName } from "../world/season";
import { SERIES_MOVES_WITHIN_MS } from "../../shared/sameSeries";
import { sides, type OeGame } from "./oraclesElixir";

/** A game as `keptGames` judges it: stored, or new to the file with its teams' stored ids, null for a team not stored. */
export interface JudgedGame {
  startedAt: number;
  gameNumber: number;
  series?: Id<"series">;
  teams: readonly [Id<"teams"> | null, Id<"teams"> | null];
}

/** Whether a game, stored or new to the file, is left as it stands: its series counts in one of `league`'s final
 *  gameweeks (`seriesStart`), or its corrected start, when one moves it, is in one. */
export async function keptGames(ctx: QueryCtx, league: string): Promise<(game: JudgedGame, corrected?: number) => Promise<boolean>> {
  const competition = await competitionByName(ctx, league);
  if (competition === null) return async () => false;
  const inFinal = await inFinalGameweek(ctx, competition._id);
  return async (game, corrected = game.startedAt) => inFinal(await seriesStart(ctx, league, game)) || (corrected !== game.startedAt && inFinal(corrected));
}

/** The start of the game 1 a game's series counts by (spec/10): its stored series'; for a later game with none, that
 *  of the pair's last game 1 within `SERIES_MOVES_WITHIN_MS` before it, unless that series already has a game of its
 *  number, as a halted series goes on in a later week; with none stored, the one the league page kept (`keptGameOne`,
 *  #1270); else its own start. */
async function seriesStart(ctx: QueryCtx, league: string, { startedAt, gameNumber, series, teams: [blue, red] }: JudgedGame): Promise<number> {
  const stored = series === undefined ? null : await ctx.db.get(series);
  if (stored?.startedAt !== undefined) return stored.startedAt;
  if (gameNumber === 1 || blue === null || red === null) return startedAt;
  const before = (await ctx.db.query("games").withIndex("by_pair", (q) => q.eq("pair", pairKey([blue, red]))).collect())
    .filter((game) => game.startedAt < startedAt && game.startedAt > startedAt - SERIES_MOVES_WITHIN_MS)
    .sort((a, b) => b.startedAt - a.startedAt);
  const lastFirst = before.findIndex((game) => game.gameNumber === 1);
  if (lastFirst < 0) return (await keptGameOne(ctx, league, [blue, red], startedAt)) ?? startedAt;
  return before.slice(0, lastFirst).every((game) => game.gameNumber < gameNumber) ? before[lastFirst]!.startedAt : startedAt;
}

/** A game new to the file as `keptGames` judges it. */
export async function judgedOe(ctx: QueryCtx, game: OeGame): Promise<JudgedGame> {
  const team = async ({ teamId }: { teamId: string }) => (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", teamId)).unique())?._id ?? null;
  const [blue, red] = sides(game);
  return { startedAt: game.startedAt, gameNumber: game.gameNumber, teams: [await team(blue), await team(red)] };
}

/** A stored game as `keptGames` judges it. */
export const judgedStored = (game: Doc<"games">): JudgedGame => ({ ...game, teams: [game.blue.team, game.red.team] });
