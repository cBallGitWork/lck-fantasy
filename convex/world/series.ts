// Series from games, and when a series turns final (spec/11, Final). Oracle's Elixir has no series
// id, so a series is a pair of teams' games from game 1 on.
import { atOwnLength, isCutShort, isSame, listsCutShort, SERIES_MOVES_WITHIN_MS } from "../../shared/sameSeries";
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
 *  later game joins the pair's open series on its match day; a later game with its last game's number
 *  is that game's replay after a remake, and takes the remake's place, on that match day too. A remake,
 *  or a game out of sequence (the file has game 2 but no game 1, as DK v Gen.G on 1 Aug 2026), is
 *  returned in `unplaced`, for an admin to see, rather than stop the rest of the day's games loading:
 *  so a later day's lone game never rewrites the pair's last series, whose week may be final. Only a series
 *  `listings` has cut short, at its own listing's length where it has one (`atOwnLength`, #1267), takes its
 *  next game on a later day, within a week: the league page lists them as one, moved there (#1171). A replay on
 *  a later day, game 1's too, takes its game's place only where the page lists the series on the replay's day and
 *  not on game 1's, moved there, cut short without the game it replaces (#1330). */
export function groupSeries<G extends SeriesGame>(games: readonly G[], listings: readonly SeriesListing[] = []): { series: Series<G>[]; unplaced: G[] } {
  const open = new Map<string, G[]>();
  const all: G[][] = [];
  const unplaced: G[] = [];
  /** A pair's open series as stored, scored on `counted` of its games. */
  const storedOf = (current: readonly G[], counted: readonly G[]) => {
    const first = current[0]!;
    return { teams: first.teamIds, startedAt: first.startedAt, score: scoreOf(first.teamIds, counted) };
  };
  const isListedOn = (current: readonly G[], game: G) => {
    const first = current[0]!;
    const stored = storedOf(current, current);
    return game.startedAt - first.startedAt < SERIES_MOVES_WITHIN_MS && listings.some((listed) => listsCutShort(stored, atOwnLength(listings, stored, listed)));
  };
  const isReplayListedOn = (current: readonly G[], game: G) => {
    const first = current[0]!;
    // Judged without the game it replaces: an abandoned game 2 that made it 2-0 leaves it cut short.
    const stored = storedOf(current, current.slice(0, -1));
    return (
      game.startedAt - first.startedAt < SERIES_MOVES_WITHIN_MS &&
      !listings.some((listed) => isSame(stored, listed)) &&
      listings.some((listed) => sameMatchDay(listed.startedAt, game.startedAt) && listsCutShort(stored, listed))
    );
  };
  for (const game of [...games].sort((a, b) => a.startedAt - b.startedAt)) {
    const key = pairKey(game.teamIds);
    const current = open.get(key);
    const last = current?.at(-1);
    const onItsDay = current !== undefined && sameMatchDay(game.startedAt, current[0]!.startedAt);
    const isReplay = last?.gameNumber === game.gameNumber && (onItsDay || isReplayListedOn(current!, game));
    if (game.gameNumber === 1 && !isReplay) {
      const fresh = [game];
      open.set(key, fresh);
      all.push(fresh);
    } else if (last?.gameNumber === game.gameNumber - 1 && (onItsDay || isListedOn(current!, game))) {
      current!.push(game);
    } else if (isReplay) {
      // The same game again: the first was remade, and only the replay counts (spec/15, Feed trouble).
      unplaced.push(current!.pop()!);
      current!.push(game);
    } else {
      unplaced.push(game);
    }
  }
  const series = all.map((seriesGames) => {
    const teamIds: [string, string] = [...seriesGames[0]!.teamIds];
    return { teamIds, games: seriesGames, score: scoreOf(teamIds, seriesGames), endedAt: gameEnd(seriesGames.at(-1)!) };
  });
  return { series, unplaced };
}

/** The games a pair's grouping without listings leaves in doubt, whose listings `groupSeries` needs: those
 *  unplaced, and a game 1 within a week of a lone game 1, which may be its replay another day (#1330); with the
 *  game 1 of each series a week or less before them, so its own listing is read too. None where none is in doubt. */
export function listingsNeeded<G extends SeriesGame>({ series, unplaced }: { series: readonly Series<G>[]; unplaced: readonly G[] }): G[] {
  const firsts = series.map((s) => s.games[0]!);
  const withinAWeek = (before: G, game: G) => game.startedAt > before.startedAt && game.startedAt - before.startedAt < SERIES_MOVES_WITHIN_MS;
  const afterLone = firsts.filter((first, i) => i > 0 && series[i - 1]!.games.length === 1 && withinAWeek(firsts[i - 1]!, first));
  const doubted = [...unplaced, ...afterLone];
  return doubted.length === 0 ? [] : [...doubted, ...firsts.filter((first) => doubted.some((game) => withinAWeek(first, game)))];
}

/** A pair's series as the league page lists it, for `groupSeries`: its teams as its games name them, its
 *  scheduled start and its length, unset where the page leaves it out. */
export interface SeriesListing {
  teams: readonly string[];
  startedAt: number;
  bestOf?: number;
}

/** Games won by each of `teamIds`, in their order. */
function scoreOf(teamIds: readonly [string, string], games: readonly SeriesGame[]): [number, number] {
  const wins = (teamId: string) => games.filter((game) => game.winnerId === teamId).length;
  return [wins(teamIds[0]), wins(teamIds[1])];
}

/** A forfeit: the LCK awards `winner` the series, `winnerGames` to 0, with no game played (a 2-0 to
 *  DNS when BFX can't field five), so it ends when it was to start. Entered by an admin, as neither
 *  feed has a game for it (#661). */
export function forfeitSeries(winner: string, loser: string, winnerGames: number, at: number): Series<never> {
  if (winner === loser) throw new Error(`A forfeit needs two teams, not ${winner} twice.`);
  if (!Number.isInteger(winnerGames) || winnerGames < 1) throw new Error(`A forfeit awards the winner at least one game, not ${winnerGames}.`);
  return { teamIds: [winner, loser], games: [], score: [winnerGames, 0], endedAt: at };
}

/** A series as lolesports.com's league page lists it: whether it is over there, how many of its games
 *  have been won by then, and how many games it is the best of, unset where the page leaves it out. */
export interface PageResult {
  over: boolean;
  gamesWon: number;
  bestOf?: number;
}

/** A stored series, and the league page's listing of it, null for one the page never listed. */
export interface StoredResult {
  score: readonly number[];
  /** Set on a forfeit an admin entered (#661). */
  forfeitAt?: number;
  listed: PageResult | null;
}

/** Whether a stored series is over: the stats file can be read part-way through one, or miss a game that
 *  won't load. A forfeit is, as an admin entered it. Level in games, one isn't, whatever the league page
 *  says: a row stopped on hours alone keeps the wins it was last read with (#1152). Otherwise one the page
 *  lists is once the page has it over and every game won there is stored: a 1-0 stored against 1-2 there
 *  isn't, nor is one short of a win at the page's length, a 1-0 in a best of 3 on a row stopped on hours
 *  (#1194). One the page never listed (the sim's, or a season loaded from files alone) is. */
export function isSeriesOver({ score, forfeitAt, listed }: StoredResult): boolean {
  if (forfeitAt !== undefined) return true;
  const [one = 0, other = 0] = score;
  if (one === other) return false;
  return listed === null || (listed.over && one + other >= listed.gamesWon && !isCutShort(score, listed.bestOf));
}

/** Whether a gameweek's series has its result, as Points and price form read it: over (`isSeriesOver`), or its week is final. */
export const hasResult = (series: StoredResult, weekFinal: boolean): boolean => weekFinal || isSeriesOver(series);

/** Whether a series is final at `now`: over (`isSeriesOver`), and the season's `finalAfterHours` after it
 *  ended, once its settled stats are in; until then it is provisional (spec/11, Final). In a season stored
 *  before the hours were kept, none is. */
export function isFinalSeries(series: StoredResult & { endedAt: number; settledStatsIn: boolean }, { finalAfterHours }: { finalAfterHours?: number }, now: number): boolean {
  return finalAfterHours !== undefined && series.settledStatsIn && isSeriesOver(series) && now >= series.endedAt + finalAfterHours * MS_PER_HOUR;
}
