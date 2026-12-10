// Series from games, and when a series turns final (spec/11, Final). Oracle's Elixir has no series
// id, so a series is a pair of teams' games from game 1 on.
import { MS_PER_SECOND } from "../../shared/time";

export interface SeriesGame {
  gameId: string;
  startedAt: number;
  gameNumber: number;
  lengthSeconds: number;
  teamIds: readonly [string, string];
  winnerId: string;
}

export interface Series<G extends SeriesGame> {
  teamIds: [string, string];
  games: G[];
  /** Games won by each team, in `teamIds` order. */
  score: [number, number];
  /** When the last game ended, in ms since the epoch. */
  endedAt: number;
}

/** The same two teams, either way round: a series is a pair's games. */
export function pairKey(teamIds: readonly [string, string]): string {
  return [...teamIds].sort().join(" v ");
}

/** Games grouped into series, in start order: game 1 opens a series for its two teams, and each
 *  later game joins the pair's open series; a later game with its last game's number is that game's
 *  replay after a remake, and takes the remake's place. A remake, or a game out of sequence (the
 *  file has game 2 but no game 1, as DK v Gen.G on 1 Aug 2026), is returned in `unplaced`, for an
 *  admin to see, rather than stop the rest of the day's games loading. */
export function groupSeries<G extends SeriesGame>(games: readonly G[]): { series: Series<G>[]; unplaced: G[] } {
  const open = new Map<string, G[]>();
  const all: G[][] = [];
  const unplaced: G[] = [];
  for (const game of [...games].sort((a, b) => a.startedAt - b.startedAt)) {
    const key = pairKey(game.teamIds);
    const current = open.get(key);
    if (game.gameNumber === 1) {
      const fresh = [game];
      open.set(key, fresh);
      all.push(fresh);
    } else if (current !== undefined && current.at(-1)!.gameNumber === game.gameNumber - 1) {
      current.push(game);
    } else if (current !== undefined && current.at(-1)!.gameNumber === game.gameNumber) {
      // The same game again: the first was remade, and only the replay counts (spec/15, Feed trouble).
      unplaced.push(current.pop()!);
      current.push(game);
    } else {
      unplaced.push(game);
    }
  }
  const series = all.map((seriesGames) => {
    const teamIds: [string, string] = [...seriesGames[0]!.teamIds];
    const wins = (teamId: string) => seriesGames.filter((game) => game.winnerId === teamId).length;
    const last = seriesGames.at(-1)!;
    const score: [number, number] = [wins(teamIds[0]), wins(teamIds[1])];
    return { teamIds, games: seriesGames, score, endedAt: last.startedAt + last.lengthSeconds * MS_PER_SECOND };
  });
  return { series, unplaced };
}

/** A forfeit: the LCK awards `winner` the series, `winnerGames` to 0, with no game played (a 2-0 to
 *  DNS when BFX can't field five), so it ends when it was to start. Entered by an admin, as neither
 *  feed has a game for it (#661). */
export function forfeitSeries(winner: string, loser: string, winnerGames: number, at: number): Series<never> {
  if (winner === loser) throw new Error(`A forfeit needs two teams, not ${winner} twice.`);
  if (!Number.isInteger(winnerGames) || winnerGames < 1) throw new Error(`A forfeit awards the winner at least one game, not ${winnerGames}.`);
  return { teamIds: [winner, loser], games: [], score: [winnerGames, 0], endedAt: at };
}

export type SeriesState = "provisional" | "final";

/** A series turns final `finalAfterMs` after it ends (3 hours, data), once its settled stats are in;
 *  until then it stays provisional (spec/11, Final). */
export function seriesState(endedAt: number, settledStatsIn: boolean, now: number, finalAfterMs: number): SeriesState {
  return settledStatsIn && now >= endedAt + finalAfterMs ? "final" : "provisional";
}
