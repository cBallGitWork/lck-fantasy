// A gameweek as Points and Live show it (spec/11, Live): its stored series, with each game still being
// read, or read and not stored yet, laid over them, and the series still to come. Pure, so it is tested
// without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { LiveGame, WeekSeries } from "../../convex/gameweeks/liveWeek";
import type { PlayedGame, PlayedPick, PlayedWeekSeries } from "../../convex/gameweeks/myPoints";
import { bestGames } from "../../convex/scoring/series";
import { coachKey } from "../../convex/squads/squad";
import { addTo } from "../../shared/addTo";
import { sum } from "../../shared/sum";
import { isSame, listsSeries, pageScore } from "../../shared/sameSeries";
import { momentIn, type SlotSeries } from "../parts";

export type PlayedGames = NonNullable<FunctionReturnType<typeof api.gameweeks.myPoints.playedGames>>;

/** A game as it stands: `won` is null once it is over with no winner known yet, and unset while it is played. */
export interface ShownGame extends Pick<PlayedGame, "game" | "points" | "counted" | "lines" | "linePoints" | "player" | "lengthSeconds"> {
  won?: boolean | null;
  /** It is being played, and `lengthSeconds` is its clock. */
  live?: true;
}

export interface ShownPick extends Omit<PlayedPick, "games"> {
  games: ShownGame[];
}

/** A series under way or over. */
export interface ShownSeries extends Pick<PlayedWeekSeries, "id" | "startedAt" | "teams" | "score"> {
  id: PlayedWeekSeries["id"];
  state: "final" | "notFinal" | "live";
  /** When it ended, once it is stored. */
  endedAt?: number;
  /** A stored one's listing on a later day it was played over or moved to, by its start: a link to that day finds it (#1262). */
  listedAt?: number;
  bestOf?: number;
  /** While it is live, the game being played or up next, and whether its feed is down. */
  live?: { game: number; down: boolean };
  picks: ShownPick[];
}

/** One still to come, both its teams known. */
export interface ToCome {
  id: string;
  startsAt: number;
  teams: [string, string];
  bestOf?: number;
  /** Its listing is over with no score: called off, or its hours are up (#1217). */
  over?: true;
}

export interface ShownWeek {
  final: boolean;
  series: ShownSeries[];
  toCome: ToCome[];
}

type Reading = NonNullable<LiveGame["reading"]>;
type ReadGame = LiveGame & { reading: Reading; number: number };

/** Both sides of a series are known: a knockout's may not be yet. */
export const known = (teams: readonly (string | null)[]): teams is [string, string] => teams.length === 2 && !teams.includes(null);

/** Each team's series in the week, in the order played: the day in `zone` and the other side; a team with none isn't there. */
export function teamSeries(schedule: readonly WeekSeries[], zone: string): Record<string, SlotSeries[]> {
  const series = new Map<string, SlotSeries[]>();
  for (const { teams, startsAt } of [...schedule].sort((a, b) => a.startsAt - b.startsAt)) {
    if (!known(teams)) continue;
    const [home, away] = teams;
    const day = momentIn(startsAt, zone, { time: false });
    addTo(series, home, { opponent: away, day });
    addTo(series, away, { opponent: home, day });
  }
  return Object.fromEntries(series);
}

/** A series' length: the league page's where it lists one, else worked from its score, passed only once the series
 *  is over, as a series won 2–0 or 2–1 was a best of 3 and one won 3 a best of 5; unknown while it is level. */
export function lengthOf(listed: number | undefined, score?: readonly number[] | null): number | undefined {
  if (listed !== undefined) return listed;
  return score && score[0] !== score[1] ? 2 * Math.max(...score) - 1 : undefined;
}

/** The week: `live` is every game with a feed, `schedule` the league page's series, `best` how many games of a series count. */
export function shownWeek(played: PlayedGames, live: readonly LiveGame[], schedule: readonly WeekSeries[], best: number): ShownWeek {
  const series: ShownSeries[] = [];
  const toCome: ToCome[] = [];
  const stored = new Set(played.series.flatMap((one) => [...gameNumbers(one).keys()]));
  const ownListing = (one: { teams: readonly string[]; startedAt: number }) => schedule.find((other) => isSame(one, { teams: other.teams, startedAt: other.startsAt }));
  for (const one of played.series) {
    const replayed = replayedSeries(one, live, best);
    // A stored series keeps the league page's length, or, once it is surely over (it or its week final), its score's.
    if ("score" in replayed) {
      const over = replayed.state === "final" || (played.final && replayed.state !== "live");
      const listed = ownListing(replayed);
      series.push(withPageScore({ ...replayed, bestOf: lengthOf(listed?.bestOf, over ? replayed.score : null) }, listed));
    }
    else toCome.push({ ...replayed, bestOf: ownListing({ ...replayed, startedAt: replayed.startsAt })?.bestOf });
  }
  // A series played over days, or cut short and moved to a later one, is read there, its stored games standing (#1171).
  // Only one whose listing has moved away can: one still listed on its own match day claims no other listing of the
  // pair that week, a best of 5 (#1278) or a best of 3 rematch while its own games are still loading (#1331).
  const storedAs = (listed: { teams: readonly string[]; startedAt: number; bestOf?: number }) => {
    const at = series.findIndex((one) => isSame(one, listed));
    return at === -1 ? series.findIndex((one) => ownListing(one) === undefined && listsSeries(one, listed)) : at;
  };
  /** A stored series joined to a listing on a later day, keeping its length where it has none. */
  const joined = (held: ShownSeries, listed: { startedAt: number; bestOf?: number }): ShownSeries =>
    isSame(held, { teams: held.teams, startedAt: listed.startedAt }) ? held : { ...held, listedAt: listed.startedAt, bestOf: held.bestOf ?? listed.bestOf };
  const read = readSeries(live.filter((game) => !stored.has(game.id)), schedule);
  for (const one of read) {
    const at = storedAs(one);
    const laid = laidOver(at === -1 ? null : series[at]!, one, best);
    if (at === -1) series.push(laid);
    else series[at] = joined(laid, one);
  }
  for (const { id, teams, startsAt, wins, bestOf, over } of schedule) {
    if (!known(teams) || read.some((one) => one.id === id) || series.some((one) => isSame(one, { teams, startedAt: startsAt }))) continue;
    const held = over ? storedAs({ teams, startedAt: startsAt, bestOf }) : -1;
    if (held !== -1) {
      series[held] = withPageScore(joined(series[held]!, { startedAt: startsAt, bestOf }), { teams, wins, over, bestOf });
      continue;
    }
    // Over with no reading and nothing stored yet: its score alone, until its stats land. One over with no score,
    // a row stopped on hours or called off on the day, is still to play (#1217).
    const score = pageScore({ wins, over, bestOf });
    if (score !== null) series.push({ id: id as ShownSeries["id"], startedAt: startsAt, teams, score, state: "notFinal", bestOf, picks: [] });
    else toCome.push({ id, startsAt, teams, bestOf, ...(over && { over: true as const }) });
  }
  return { final: played.final, series: series.sort((a, b) => a.startedAt - b.startedAt), toCome: toCome.sort((a, b) => a.startsAt - b.startsAt) };
}

/** The week's series of these two teams that starts about then, or else the stored one a listing then is, played
 *  over days or moved there, by the listing it was joined to or else by its games (#1171, #1262): its id changes
 *  once its games are stored. */
export const seriesAt = ({ series, toCome }: ShownWeek, teams: [string, string], startsAt: number): ShownSeries | ToCome | undefined =>
  series.find((one) => isSame(one, { teams, startedAt: startsAt })) ??
  series.find((one) => one.listedAt !== undefined && isSame({ teams: one.teams, startedAt: one.listedAt }, { teams, startedAt: startsAt })) ??
  toCome.find((one) => isSame({ ...one, startedAt: one.startsAt }, { teams, startedAt: startsAt })) ??
  series.find((one) => listsSeries(one, { teams, startedAt: startsAt, bestOf: one.bestOf }));

export { isSame };

/** Each game of a stored series by its id, with its number: its coaches played them all. */
const gameNumbers = ({ picks }: PlayedWeekSeries) => new Map(picks.flatMap((pick) => pick.games.map((game) => [game.id, game.game] as const)));

/** A stored series the league page has over and won in more games than are stored shows the page's score, as
 *  Schedule does (#1150): its stored games' points stand and it is Not final until the rest load. A sim replay
 *  under way keeps its result hidden (#1331). */
function withPageScore(held: ShownSeries, listed: Pick<WeekSeries, "teams" | "wins" | "over" | "bestOf"> | undefined): ShownSeries {
  const page = listed === undefined || held.state === "live" ? null : pageScore(listed);
  if (page === null || sum(page) <= sum(held.score)) return held;
  const winsOf = (team: string) => page[listed!.teams.indexOf(team)] ?? 0;
  return { ...held, score: [winsOf(held.teams[0]), winsOf(held.teams[1])], state: "notFinal" };
}

/** A stored series as it is; or, while the sim replays it, only the games replayed so far, the one being
 *  replayed at its reading, and still to come before the first. */
function replayedSeries(series: PlayedWeekSeries, live: readonly LiveGame[], best: number): ShownSeries | ToCome {
  const { id, startedAt, endedAt, teams, score, final, picks } = series;
  const numbers = gameNumbers(series);
  const replays = new Map(live.filter((game) => game.state === "polling" && numbers.has(game.id)).map((game) => [game.id, game]));
  if (replays.size === 0) return { id, startedAt, endedAt, teams, score, state: final ? "final" : "notFinal", picks };
  const now = [...replays.values()].flatMap((game) => (game.reading === null ? [] : [{ ...game, reading: game.reading, number: numbers.get(game.id)! }]));
  const over = picks.map(({ key, team, games }) => ({ key, team, points: 0, games: games.filter((game) => !replays.has(game.id)) as ShownGame[] }));
  const gamesOver = numbers.size - replays.size;
  if (now.length === 0 && gamesOver === 0) return { id, startsAt: startedAt, teams };
  const wonBy = (team: string) => over.find((pick) => pick.key === coachKey(team))?.games.filter((game) => game.won).length ?? 0;
  return {
    id, startedAt, teams, score: [wonBy(teams[0]), wonBy(teams[1])], state: "live",
    live: { game: now[0]?.number ?? gamesOver + 1, down: false },
    picks: withReadings(over, now, () => undefined, best),
  };
}

/** The games read of one series, with what the league page says of it. */
interface ReadSeries {
  id: string;
  startedAt: number;
  teams: [string, string];
  wins?: number[];
  bestOf?: number;
  /** More of it may still be played. */
  underWay: boolean;
  games: ReadGame[];
}

/** The read games by series: the league page's, or for one an admin pasted in, its two teams'. */
function readSeries(live: readonly LiveGame[], schedule: readonly WeekSeries[]): ReadSeries[] {
  const groups = new Map<string, { listed?: WeekSeries; games: (LiveGame & { reading: Reading })[] }>();
  for (const game of live) {
    const { reading } = game;
    if (reading === null || !known(reading.teams)) continue;
    const listed = schedule.find((one) => one.games.some(({ id }) => id === game.id));
    const key = listed?.id ?? [...reading.teams].sort().join(" v ");
    const group = groups.get(key) ?? { listed, games: [] };
    group.games.push({ ...game, reading });
    groups.set(key, group);
  }
  return [...groups].map(([id, { listed, games }]) => {
    games.sort((a, b) => a.reading.startedAt - b.reading.startedAt);
    const teams = listed !== undefined && known(listed.teams) ? listed.teams : (games[0]!.reading.teams as [string, string]);
    return {
      id, teams, wins: listed?.wins, bestOf: listed?.bestOf,
      startedAt: listed?.startsAt ?? games[0]!.reading.startedAt,
      underWay: listed === undefined ? games.some((game) => !game.reading.finished) : !listed.over,
      games: games.map((game, i) => ({ ...game, number: listed?.games.find((one) => one.id === game.id)?.number ?? i + 1 })),
    };
  });
}

/** A read series over its stored games, if any are in: a stored game stands, and the rest are read. */
function laidOver(held: ShownSeries | null, read: ReadSeries, best: number): ShownSeries {
  const inStore = new Set(held?.picks.flatMap((pick) => pick.games.map((game) => game.game)));
  // A game with a later one read or stored is over, even if its own feed died before its last frame (#1219).
  const latest = Math.max(...inStore, ...read.games.map((game) => game.number));
  const games = read.games.filter((game) => !inStore.has(game.number))
    .map((game) => (game.number < latest && !game.reading.finished ? { ...game, reading: { ...game.reading, finished: true } } : game));
  if (held !== null && games.length === 0) return held;
  const teams = held?.teams ?? read.teams;
  const winsOf = (team: string) => read.wins?.[read.teams.indexOf(team)] ?? held?.score[held.teams.indexOf(team)] ?? 0;
  const score: [number, number] = [winsOf(teams[0]), winsOf(teams[1])];
  const over = inStore.size + games.filter((game) => game.reading.finished).length;
  // The feed names no winner: it is known where one side alone has won, and no game over is still unsaid.
  const swept = teams.find((_, i) => score[i]! > 0 && score[1 - i] === 0 && score[i]! >= over);
  const playing = read.underWay ? games.find((game) => !game.reading.finished) : undefined;
  return {
    id: held?.id ?? (read.id as ShownSeries["id"]),
    startedAt: held?.startedAt ?? read.startedAt,
    teams, score, bestOf: read.bestOf ?? held?.bestOf,
    state: read.underWay ? "live" : "notFinal",
    ...(read.underWay && { live: { game: playing?.number ?? over + 1, down: playing?.state === "down" } }),
    picks: withReadings(held?.picks.map((pick) => ({ ...pick, coachResult: undefined })) ?? [], games, (team) => (swept === undefined ? null : team === swept), best, read.underWay),
  };
}

/** Each pick with its read games among its others, and which of them count: `wonBy` says who won one that is over. */
function withReadings(picks: readonly ShownPick[], games: readonly ReadGame[], wonBy: (team: string) => boolean | null | undefined, best: number, underWay = true): ShownPick[] {
  const read = new Map<string, { team: string; game: ShownGame }[]>();
  for (const { number, reading } of games) {
    const playing = !reading.finished && underWay;
    for (const { key, team, points, lines, linePoints, player } of reading.picks) {
      addTo(read, key, { team, game: { game: number, points, lines, linePoints, player, lengthSeconds: reading.lengthSeconds, counted: false, ...(playing ? { live: true as const } : { won: wonBy(team) ?? null }) } });
    }
  }
  const held = new Map(picks.map((pick) => [pick.key, pick]));
  return [...new Set([...held.keys(), ...read.keys()])].flatMap((key) => {
    const all = [...(held.get(key)?.games ?? []), ...(read.get(key) ?? []).map((one) => one.game)].sort((a, b) => a.game - b.game);
    if (all.length === 0) return [];
    const counted = bestGames(all.map((game) => game.points), { bestGames: best });
    return [{ key, team: held.get(key)?.team ?? read.get(key)![0]!.team, points: sum(all.filter((_, i) => counted.has(i)).map((game) => game.points)), games: all.map((game, i) => ({ ...game, counted: counted.has(i) })) }];
  });
}
