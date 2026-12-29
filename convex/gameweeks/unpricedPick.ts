// A pick who scored with no price row, as a player signed mid-split may before an admin prices him (spec/02): Home
// names him as the week's star (#817) and Stats lists him (#1201), from the series he played.
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { coachKey, playerKey, type Pick } from "../squads/squad";
import { teamCodesOf } from "../world/teams";

/** His pick as his last series in `gameweek` has him, or his last series of all with no gameweek: the team he played it
 *  for and, for a player, the role he played in it, as there is no roster role without a price row. */
export async function unpricedPick(ctx: QueryCtx, competition: string, season: Doc<"seasons">["_id"], key: string, gameweek?: number): Promise<Pick> {
  const rows = await ctx.db.query("seriesPoints").withIndex("by_pick", (q) => q.eq("season", season).eq("key", key)).collect();
  const last = rows.filter((one) => gameweek === undefined || one.gameweek === gameweek).at(-1);
  const series = last && (await ctx.db.get(last.series));
  const codes = await teamCodesOf(ctx, competition);
  const teamId = series?.teams.map((one) => codes.get(one)).find((code) => code !== last?.opponent);
  const where = gameweek === undefined ? "the season" : `gameweek ${gameweek}`;
  if (series === null || series === undefined || teamId === undefined) throw new Error(`${key} scored in ${where} with no price row and in none of its series.`);
  if (key === coachKey(teamId)) return { id: teamId, teamId, role: "coach" };
  const id = key.slice(playerKey("").length);
  const players = new Set((await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", id)).collect()).map((one) => one._id));
  const games = await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series._id)).collect();
  for (const game of games.sort((a, b) => b.gameNumber - a.gameNumber)) {
    const lineups = await ctx.db.query("gameLineups").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    const his = lineups.find((one) => players.has(one.player));
    if (his !== undefined) return { id, teamId, role: his.role };
  }
  throw new Error(`${key} has points in series ${series._id} and no game in it.`);
}
