// A stored series' games for every pick in it (spec/05): each player's games, scored by the role he
// played on the day, and each team's for its coach, with whether it won the series. Picks name a
// team by code, so a stored team is read by its code (convex/world/teams.ts).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { PickSeries } from "../gameweeks/weekPoints";
import type { PlayerGameStats, TeamGameStats } from "../scoring/game";
import { pickKey } from "../squads/squad";

type Side = Doc<"games">["blue"];

/** A team's lines in a game for its coach, the other side's objectives beside them. */
function teamGame(game: Doc<"games">, ours: Side, theirs: Side): TeamGameStats {
  const { won, firstTower, drakes, barons, elders } = ours;
  return { won, lengthSeconds: game.lengthSeconds, firstTower, drakes, barons, elders, opponent: { drakes: theirs.drakes, barons: theirs.barons, elders: theirs.elders } };
}

/** A player's stored game. Solo kills and steals come with Leaguepedia's match data; until it is in
 *  they score 0, as the sim's games, which have none (data/lck/2026/README.md). */
function playerGame(stats: Doc<"gameStats">, role: PlayerGameStats["role"]): PlayerGameStats {
  return {
    role,
    kills: stats.kills,
    deaths: stats.deaths,
    assists: stats.assists,
    goldDiffAt15: stats.goldDiffAt15,
    soloKills: stats.soloKills ?? 0,
    firstBlood: stats.firstBloodKill,
    biggestMultikill: stats.biggestMultikill,
    steals: stats.steals ?? 0,
  };
}

/** Each pick's games in the series, by `pickKey`, in game order: a player by his handle, a coach by
 *  its team's code from `codes`. A team in the series with no code is a broken load, said so. */
export async function storedSeriesGames(ctx: QueryCtx, series: Doc<"series">, codes: ReadonlyMap<Id<"teams">, string>): Promise<Map<string, PickSeries>> {
  const codeOf = (team: Id<"teams">) => {
    const code = codes.get(team);
    if (code === undefined) throw new Error(`Team ${team} in series ${series._id} has no code in data.`);
    return code;
  };
  const games = await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series._id)).collect();
  games.sort((a, b) => a.gameNumber - b.gameNumber);
  const players = new Map<string, PlayerGameStats[]>();
  const coaches = new Map<Id<"teams">, TeamGameStats[]>(series.teams.map((team) => [team, []]));
  for (const game of games) {
    coaches.get(game.blue.team)?.push(teamGame(game, game.blue, game.red));
    coaches.get(game.red.team)?.push(teamGame(game, game.red, game.blue));
    const lineups = await ctx.db.query("gameLineups").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    for (const lineup of lineups) {
      const row = stats.find((one) => one.player === lineup.player);
      const player = await ctx.db.get(lineup.player);
      if (row === undefined || player === null) throw new Error(`Game ${game.oeId} has no stats for player ${lineup.player}.`);
      const key = pickKey({ id: player.handle, teamId: codeOf(lineup.team), role: lineup.role });
      players.set(key, [...(players.get(key) ?? []), playerGame(row, lineup.role)]);
    }
  }
  const won = (team: Id<"teams">) => {
    const at = series.teams.indexOf(team);
    return series.score[at]! > series.score[1 - at]!;
  };
  const picks = new Map<string, PickSeries>([...players].map(([key, list]) => [key, { games: list }]));
  for (const [team, list] of coaches) picks.set(pickKey({ id: codeOf(team), teamId: codeOf(team), role: "coach" }), { games: list, wonSeries: won(team) });
  return picks;
}
