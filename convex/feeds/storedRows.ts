// A stored game's Oracle's Elixir rows (ARCHITECTURE.md, Data), kept in `gameRows` since #1205 so reading a game
// or its stats stays small. A game stored before then holds them itself, on its sides and its stats, until
// convex/feeds/moveRows.ts moves them; until it has, they are read where they stand.
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { oeGame, rowSent, type OeRow } from "./oraclesElixir";

/** A stored game as Oracle's Elixir sent it, rebuilt from the rows kept, with its stats rows by participant. */
export async function storedOeGame(ctx: QueryCtx, game: Doc<"games">) {
  const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
  stats.sort((a, b) => a.participantId - b.participantId);
  const kept = await ctx.db.query("gameRows").withIndex("by_game", (q) => q.eq("game", game._id)).unique();
  return { oe: oeGame(game.oeId, kept?.rows ?? rowsHeld(game, stats)), stats };
}

/** The rows a game stored before #1205 holds itself: its players' by participant, then its blue and red sides'. */
export function rowsHeld(game: Doc<"games">, stats: readonly Doc<"gameStats">[]): OeRow[] {
  const byParticipant = [...stats].sort((a, b) => a.participantId - b.participantId);
  const rows = [...byParticipant.map((s) => s.raw), game.blue.raw, game.red.raw];
  if (rows.some((row) => row === undefined)) throw new Error(`Game ${game.oeId} has no Oracle's Elixir rows kept.`);
  return rows as OeRow[];
}

/** The date, league and year the file gave a game: on the game, or on its blue side's row until it is moved. */
export function sentOf(game: Doc<"games">) {
  if (game.sent !== undefined) return game.sent;
  if (game.blue.raw === undefined) throw new Error(`Game ${game.oeId} has no Oracle's Elixir rows kept.`);
  return rowSent(game.blue.raw);
}
