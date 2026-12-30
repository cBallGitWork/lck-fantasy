// How each manager's week went beside everyone's, kept on their points row as a gameweek turns final, for a profile's
// History (spec/12, Manager profile) and the cheer lines (spec/14, Lines): their overall rank and its move, their rank in
// the week alone, and whether their score is among the gameweek's highest or lowest. The managers are read and stored a
// page at a time, as their points are.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type ActionCtx } from "../_generated/server";
import { entryGameweekOf } from "../gameweeks/entryGameweeks";
import { ENTRIES_PER_PAGE, everyPage } from "../gameweeks/pointsStore";
import { scoreBandValue } from "../schema";
import type { FinishersPage } from "../leagues/seasonFinishes";
import { leagueTable, rankMovement } from "../leagues/tables";
import { latestStored } from "../leagues/tabs";
import { bandCuts, scoreBand } from "./fit";

type Week = { season: Id<"seasons">; gameweek: number };
const moveArg = v.object({ entry: v.id("entries"), rank: v.number(), weekRank: v.number(), rankMove: v.number(), band: v.optional(scoreBandValue) });

/** The share of managers in the high band, and in the low; null on a season stored before it held one. */
export const bandShare = internalQuery({
  args: { season: v.id("seasons") },
  handler: async (ctx, { season }): Promise<number | null> => (await ctx.db.get(season))?.settings.cheerLines?.bandShare ?? null,
});

export const storeMoves = internalMutation({
  args: { gameweek: v.number(), moves: v.array(moveArg) },
  handler: async (ctx, { gameweek, moves }): Promise<null> => {
    for (const { entry, ...kept } of moves) {
      const row = await entryGameweekOf(ctx, entry, gameweek);
      if (row !== null) await ctx.db.patch(row._id, kept);
    }
    return null;
  },
});

/** Every manager's ranks, move and band kept, from Overall's season table after the gameweek and after the one stored before it. A
 *  season stored before it held the band's share keeps no band. */
export async function keepMoves(ctx: ActionCtx, { season, gameweek }: Week): Promise<void> {
  const share: number | null = await ctx.runQuery(internal.following.weekMoves.bandShare, { season });
  const pages = await everyPage((paginationOpts): Promise<FinishersPage> => ctx.runQuery(internal.leagues.seasonFinishes.finishersPage, { season, through: gameweek, paginationOpts }));
  const { range, gameweeks } = pages[0]!;
  const finishers = new Map(pages.flatMap((page) => page.finishers).map((one) => [one.member.entryId, one]));
  if (finishers.size === 0) return;
  const all = [...finishers.values()];
  const table = leagueTable(all.map((one) => one.member), range, range.first, gameweek);
  // Against the latest gameweek with points stored: a week whose every series was moved out has none (#1314).
  const previous = latestStored(gameweeks, gameweek - 1);
  const ranked = all.filter((one) => previous !== null && one.firstGameweek <= previous).map((one) => one.member);
  const places = rankMovement(previous === null ? [] : leagueTable(ranked, range, range.first, previous), table);
  const weekRanks = new Map(leagueTable(all.map((one) => one.member), { first: gameweek, last: gameweek }, gameweek, gameweek).map((row) => [row.entryId, row.rank]));
  const cuts = share === null ? null : bandCuts(table.map((row) => row.gameweekPoints), share);
  // A first week has no move, so no arrow.
  const moves = table.map((row) => ({
    entry: finishers.get(row.entryId)!.entry,
    rank: row.rank,
    weekRank: weekRanks.get(row.entryId)!,
    rankMove: places.get(row.entryId) ?? 0,
    ...(cuts && { band: scoreBand(row.gameweekPoints, cuts) }),
  }));
  for (let from = 0; from < moves.length; from += ENTRIES_PER_PAGE) {
    await ctx.runMutation(internal.following.weekMoves.storeMoves, { gameweek, moves: moves.slice(from, from + ENTRIES_PER_PAGE) });
  }
}
