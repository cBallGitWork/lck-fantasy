// The builders the Series fixtures share: a person, a side, a game, a player's and a coach's line,
// a roster, and a played series' You and Average (fixtures.ts).

import { BEST_OF, CAPTAIN_MULTIPLIER, COMPETITION, countedGames, EVERYONE, MY_PLAYERS, PICK_TEAM_SQUAD, playedIn, playerId, seriesPoints, TEAMS, weekGamesOf, type Kda, type LineWord, type Series, type TeamCode } from "../../fixtures/week3";
import { ROSTERS } from "../../fixtures/rosters";
import { seriesById } from "../../fixtures/series";
import { sum } from "../../../shared/sum";
import { gameWon } from "./games";
import { isBench, ROLE_KEYS, type RoleKey } from "../../rift";
import type { CoachCell, GameCell, Person, PlayedSeries, PlayerLine, Roster, SeriesWhen } from "./types";
import { bestOfWords } from "../../parts";

const FORMAT = bestOfWords(BEST_OF);
/** Where VOD links go until #36 fetches each game's own (spec/12). */
export const VOD = "https://lolesports.com/vods";

/** His effective ownership, made up as his Stats owned share until the backend counts it (#36); a sub off the Stats list is started by no one. */
const eoPctOf = (name: string) => EVERYONE.find((p) => p.name === name)?.ownedPct ?? 0;

/** Your stake in him, Baron Steal FC's nine as Pick Team has them every week: 1 starting, the Captain's ×1.5, 0 on the bench or not yours. */
function stakeOf(name: string): number {
  const pick = PICK_TEAM_SQUAD.find((p) => p.name === name);
  if (!pick || isBench(pick.slot)) return 0;
  return pick.mark === "C" ? CAPTAIN_MULTIPLIER : 1;
}

export const person = (name: string): Person => ({
  id: playerId(name),
  name,
  mine: MY_PLAYERS.has(name) || undefined,
  eoPct: eoPctOf(name),
  stake: stakeOf(name),
});

export const side = (code: TeamCode, record: string) => ({ code, name: TEAMS[code], record });

export function when(list: Series[], id: string, week: number): SeriesWhen {
  const s = seriesById(list, id);
  return { format: FORMAT, competition: COMPETITION, week, day: s.day, date: s.date, local: s.local };
}

/** A game: champion, K/D/A, points and the lines earned; dropped from the best 2 when `counts` is false. */
export const g = (champion: string, kda: Kda, points: number, lines: LineWord[] = [], counts = true): GameCell => ({ champion, kda, lines, points, counts });

export const c = (lines: LineWord[], points: number, counts = true): CoachCell => ({ lines, points, counts });

/** A player's line. */
export const player = (role: RoleKey, name: string, games: (GameCell | null)[], total: number, sub?: true): PlayerLine => ({
  ...person(name),
  role,
  games,
  total,
  sub,
});

/**
 * A Baron Steal FC player's line: his games as every page shows them (src/fixtures/games.ts), the
 * points his squad gives them, at Points' moment or once final.
 */
export function squadLine(role: RoleKey, name: string, seriesId: string, final: boolean): PlayerLine {
  const played = playedIn(name, seriesId, final);
  const counted = countedGames(played.games);
  const games = weekGamesOf(name, seriesId, final).map((d, i) => {
    if (!d.champion || !d.kda) throw new Error(`${name}'s game ${i + 1} in ${seriesId} has no champion or K/D/A`);
    return g(d.champion, d.kda, played.games[i] ?? 0, [...d.lines], counted.has(i));
  });
  return player(role, name, games, seriesPoints(played.games));
}

/** A Baron Steal FC coach's games: his lines as every page shows them, the points his squad gives them. */
export function squadCoachGames(name: string, seriesId: string, final: boolean): CoachCell[] {
  const played = playedIn(name, seriesId, final);
  const counted = countedGames(played.games);
  return weekGamesOf(name, seriesId, final).map((d, i) => c([...d.lines], played.games[i] ?? 0, counted.has(i)));
}

/**
 * A played series with its score, and its line: You as the picture adds it up from the page, your players' and
 * your coach's series totals (Baron Steal FC's bench, KT's, plays in none of these), and the
 * picture's made-up Average.
 */
export function withLine(series: Omit<PlayedSeries, "line" | "score">, average: number): PlayedSeries {
  const mine = [series.home, series.away].flatMap((team) => [...team.players, team.coach]).filter((one) => one.mine);
  const wins = (code: string) => series.games.filter((game) => gameWon(game, code)).length;
  return { ...series, score: [wins(series.home.code), wins(series.away.code)], line: { you: sum(mine.map((one) => one.total)), average } };
}

/** A team's roster before a series: its five in role order, then its coach, from the shared rosters. */
export function roster(code: TeamCode, record: string): Roster {
  const people = ROSTERS[code].map((name) => person(name));
  const at = (i: number) => {
    const p = people[i];
    if (!p) throw new Error(`${code}'s roster has no place ${i}`);
    return p;
  };
  return { ...side(code, record), players: ROLE_KEYS.map((role, i) => ({ ...at(i), role })), coach: at(ROLE_KEYS.length) };
}
