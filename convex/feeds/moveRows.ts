// Games stored before #1205 held their Oracle's Elixir rows themselves, on their sides and their stats, so every
// page reading a week's points read them too. This moves each game's into `gameRows`, leaving its date, league
// and year on the game, a batch at a time, each batch booking the next. Run once on each deployment, by name:
// `npx convex run feeds/moveRows:moveRows`. Until it has, each game's rows are read where they stand
// (convex/feeds/storedRows.ts).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation } from "../_generated/server";
import { rowSent } from "./oraclesElixir";
import { rowsHeld } from "./storedRows";

/** Games read per batch: each still carries its rows, about 31 KB. */
const GAMES_A_BATCH = 25;

/** A side's lines without its row. */
function withoutRow(side: Doc<"games">["blue"]) {
  const line = { ...side };
  delete line.raw;
  return line;
}

export const moveRows = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, { cursor = null }): Promise<{ moved: number; more: boolean }> => {
    const { page, continueCursor, isDone } = await ctx.db.query("games").paginate({ cursor, numItems: GAMES_A_BATCH });
    const held = page.filter((game) => game.blue.raw !== undefined);
    for (const game of held) {
      const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
      await ctx.db.insert("gameRows", { game: game._id, rows: rowsHeld(game, stats) });
      await ctx.db.patch(game._id, { blue: withoutRow(game.blue), red: withoutRow(game.red), sent: rowSent(game.blue.raw!) });
      for (const row of stats) await ctx.db.patch(row._id, { raw: undefined });
    }
    if (!isDone) await ctx.scheduler.runAfter(0, internal.feeds.moveRows.moveRows, { cursor: continueCursor });
    return { moved: held.length, more: !isDone };
  },
});
