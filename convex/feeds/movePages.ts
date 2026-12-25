// Games stored before #785 held their Leaguepedia page themselves, so every read of a game read the
// page too. This moves each into `gamePages`, a batch at a time, each batch booking the next. Run once
// on each deployment, by name: `npx convex run feeds/movePages:movePages`. Until it has, each page is
// still read where it stands (convex/feeds/load.ts, `pageOf`).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";

/** Games read per batch: each still carries its page, about 150 KB. */
const GAMES_A_BATCH = 15;

export const movePages = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, { cursor = null }): Promise<{ moved: number; more: boolean }> => {
    const { page, continueCursor, isDone } = await ctx.db.query("games").paginate({ cursor, numItems: GAMES_A_BATCH });
    const held = page.filter((game) => game.matchData !== undefined);
    for (const game of held) {
      await ctx.db.insert("gamePages", { game: game._id, page: game.matchData });
      await ctx.db.patch(game._id, { matchData: undefined });
    }
    if (!isDone) await ctx.scheduler.runAfter(0, internal.feeds.movePages.movePages, { cursor: continueCursor });
    return { moved: held.length, more: !isDone };
  },
});
