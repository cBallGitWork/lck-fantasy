// A stored series' games for every pick in it (spec/05): each player's games, scored by the role he
// played on the day, and each team's for its coach, with whether it won the series. Picks name a
// team by code, so a stored team is read by its code (convex/world/teams.ts).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { coachGameStats, type PlayerGameStats, type TeamGameStats } from "../scoring/game";
import { pickKey } from "../squads/squad";
import { shownName } from "../world/season";
import { splitHandle } from "../world/splitHandle";
import { addTo } from "../../shared/addTo";
import { sum } from "../../shared/sum";

/** Where a stored game was played: its Oracle's Elixir id, its number in the series, and the pick's team's code. */
interface InSeries {
  oeId: string;
  gameNumber: number;
  team: string;
}

/** A pick's games in a stored series (`PickSeries`), each with its place and, for a player, his champion. A series level
 *  in games is won by nobody yet: its file was read part-way through it. */
export type StoredPickSeries =
  | { games: (PlayerGameStats & InSeries & { champion: string })[] }
  | { games: (TeamGameStats & InSeries)[]; wonSeries: boolean | null };

/** A coach's series has no win or loss while it isn't over (`isSeriesOver`): stored 1-0 part-way through a best of 3, neither
 *  has happened (spec/05). Points and price form both read it. */
export const resultOnceOver = (one: StoredPickSeries, over: boolean): StoredPickSeries => ("wonSeries" in one && !over ? { ...one, wonSeries: null } : one);

/** A player's stored game. Solo kills and steals come with Leaguepedia's match data; until it is in
 *  they score 0. */
function playerGame(game: Doc<"games">, stats: Doc<"gameStats">, lineup: Doc<"gameLineups">): PlayerGameStats {
  return {
    role: lineup.role,
    won: game.winner === lineup.team,
    lengthSeconds: game.lengthSeconds,
    kills: stats.kills,
    deaths: stats.deaths,
    assists: stats.assists,
    goldLeadAt: stats.goldLeadAt,
    soloKills: stats.soloKills ?? 0,
    firstBlood: stats.firstBlood,
    biggestMultikill: stats.biggestMultikill,
    steals: stats.steals ?? 0,
  };
}

/** Each pick's games in the series, by `pickKey`, in game order: a player by the handle his picks hold
 *  in the series' split, which prices `priced` (convex/world/splitHandle.ts), a coach by
 *  its team's code from `codes`. A team in the series with no code is a broken load, said so. `held`
 *  is any of its games already read: its score counts every game (convex/world/series.ts), so they are
 *  read again only when some are missing, such as a game started after the next deadline. */
export async function storedSeriesGames(ctx: QueryCtx, series: Doc<"series">, codes: ReadonlyMap<Id<"teams">, string>, priced: ReadonlySet<string>, held: readonly Doc<"games">[] = []): Promise<Map<string, StoredPickSeries>> {
  const codeOf = (team: Id<"teams">) => {
    const code = codes.get(team);
    if (code === undefined) throw new Error(`Team ${team} in series ${series._id} has no code in data.`);
    return code;
  };
  const games = held.length === sum(series.score) ? [...held] : await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series._id)).collect();
  games.sort((a, b) => a.gameNumber - b.gameNumber);
  const rowOf = new Map<Id<"players">, Doc<"players"> | null>();
  const players = new Map<string, (PlayerGameStats & InSeries & { champion: string })[]>();
  const coaches = new Map<Id<"teams">, (TeamGameStats & InSeries)[]>(series.teams.map((team) => [team, []]));
  for (const game of games) {
    const { oeId, gameNumber } = game;
    coaches.get(game.blue.team)?.push({ ...coachGameStats(game.blue, game.red, game.lengthSeconds), oeId, gameNumber, team: codeOf(game.blue.team) });
    coaches.get(game.red.team)?.push({ ...coachGameStats(game.red, game.blue, game.lengthSeconds), oeId, gameNumber, team: codeOf(game.red.team) });
    const lineups = await ctx.db.query("gameLineups").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    for (const lineup of lineups) {
      const row = stats.find((one) => one.player === lineup.player);
      const player = rowOf.get(lineup.player) ?? (await ctx.db.get(lineup.player));
      rowOf.set(lineup.player, player);
      if (row === undefined || player === null) throw new Error(`Game ${game.oeId} has no stats for player ${lineup.player}.`);
      const team = codeOf(lineup.team);
      const key = pickKey({ id: await splitHandle(ctx, player, shownName(player), priced), teamId: team, role: lineup.role });
      addTo(players, key, { ...playerGame(game, row, lineup), oeId, gameNumber, team, champion: lineup.champion });
    }
  }
  const won = (team: Id<"teams">) => {
    const at = series.teams.indexOf(team);
    const [ours, theirs] = [series.score[at]!, series.score[1 - at]!];
    return ours === theirs ? null : ours > theirs;
  };
  const picks = new Map<string, StoredPickSeries>([...players].map(([key, list]) => [key, { games: list }]));
  for (const [team, list] of coaches) picks.set(pickKey({ id: codeOf(team), teamId: codeOf(team), role: "coach" }), { games: list, wonSeries: won(team) });
  return picks;
}
