// Series from games, and when a series turns final (spec/11, Final). Oracle's Elixir has no series
// id, so a series is a pair of teams' games from game 1 on.
import { MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";

/** Two game 1s of a pair starting closer than this are on one match day, even one past midnight. In
 *  2025 and 2026 the LCK's and LEC's match days ran under 8 hours from first start to last, and a
 *  pair's series started 69 hours apart at the closest. */
export const SAME_MATCH_DAY_MS = 12 * MS_PER_HOUR;

/** Whether two starts of one pair's series are the same series': on one match day. */
export const sameMatchDay = (one: number, other: number): boolean => Math.abs(one - other) < SAME_MATCH_DAY_MS;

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

/** When a game ended, in ms since the epoch. */
export const gameEnd = (game: { startedAt: number; lengthSeconds: number }): number => game.startedAt + game.lengthSeconds * MS_PER_SECOND;

/** The same two teams, either way round: a series is a pair's games. */
export function pairKey(teamIds: readonly [string, string]): string {
  return [...teamIds].sort().join(" v ");
}

/** Games grouped into series, in start order: game 1 opens a series for its two teams, and each
 *  later game joins the pair's open series; a later game with its last game's number is that game's
 *  replay after a remake, and takes the remake's place, a game 1 only on the same match day. A remake,
 *  or a game out of sequence (the file has game 2 but no game 1, as DK v Gen.G on 1 Aug 2026), is
 *  returned in `unplaced`, for an admin to see, rather than stop the rest of the day's games loading. */
export function groupSeries<G extends SeriesGame>(games: readonly G[]): { series: Series<G>[]; unplaced: G[] } {
  const open = new Map<string, G[]>();
  const all: G[][] = [];
  const unplaced: G[] = [];
  for (const game of [...games].sort((a, b) => a.startedAt - b.startedAt)) {
    const key = pairKey(game.teamIds);
    const current = open.get(key);
    const last = current?.at(-1);
    const remadeGameOne = last?.gameNumber === 1 && sameMatchDay(game.startedAt, last.startedAt);
    if (game.gameNumber === 1 && !remadeGameOne) {
      const fresh = [game];
      open.set(key, fresh);
      all.push(fresh);
    } else if (current !== undefined && last?.gameNumber === game.gameNumber - 1) {
      current.push(game);
    } else if (current !== undefined && last?.gameNumber === game.gameNumber) {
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
    const score: [number, number] = [wins(teamIds[0]), wins(teamIds[1])];
    return { teamIds, games: seriesGames, score, endedAt: gameEnd(seriesGames.at(-1)!) };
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

/** Whether a series is final at `now`: the season's `finalAfterHours` after it ended, once its settled
 *  stats are in; until then it is provisional (spec/11, Final). One level in games isn't over: the file
 *  was read part-way through it. In a season stored before the hours were kept, none is. */
export function isFinalSeries(series: { endedAt: number; settledStatsIn: boolean; score: readonly number[] }, { finalAfterHours }: { finalAfterHours?: number }, now: number): boolean {
  const [one, other] = series.score;
  return finalAfterHours !== undefined && series.settledStatsIn && one !== other && now >= series.endedAt + finalAfterHours * MS_PER_HOUR;
}
