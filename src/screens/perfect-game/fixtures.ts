// Perfect game's own made-up data: Weeks 1 and 2 final and Week 3 so far, at the preview's moment
// (src/fixtures/weeks.ts, NOW). The seven and their points are the shared PERFECT_GAMES, picked from
// every player's week; this adds what only this page shows. Baron Steal FC's players' games are his
// squad's, so they agree with Points, Live and the cards.

import {
  COMPETITION,
  countedGames,
  figuresOf,
  MY_EARLIER_WEEKS,
  MY_WEEK3,
  PERFECT_GAMES,
  playerId,
  POINTS_SQUAD,
  SERIES_BY_WEEK,
  weekGamesOf,
  winnerOf,
  type PerfectPick,
} from "../../fixtures/week3";
import { TOP_MANAGER } from "../../fixtures/managers";
import { weekLine } from "../../parts";
import type { PerfectGameData, PerfectPlayer, PlayerSeries } from "./types";
import { weekSeries } from "./words";

/** Whose games the picture draws, champion and win, from every page's games (src/fixtures/games.ts): Week 3's alone. */
const DRAWN = new Set(["Faker"]);

/** A starter's series: his points in each, and the drawn games of a squad member in Week 3 once the series is over; a live one shows its points so far. */
function seriesFor(pick: PerfectPick, week: number): PlayerSeries[] {
  const squad = week === 3 && DRAWN.has(pick.name) ? POINTS_SQUAD.find((p) => p.name === pick.name) : undefined;
  return pick.played.map(({ id, points }) => {
    const played = squad?.series.find((s) => s.id === id);
    if (!squad || !played) return { id, points };
    const winners = played.games.map((_, i) => winnerOf(id, i));
    if (winners.some((w) => w === undefined)) return { id, points };
    const counted = countedGames(played.games);
    const games = weekGamesOf(pick.name, id).flatMap((g, i) => {
      const gamePoints = played.games[i];
      if (gamePoints === undefined || !g.champion) return [];
      return [{ champion: g.champion, won: winners[i] === squad.team, points: gamePoints, counted: counted.has(i) }];
    });
    return { id, points, games };
  });
}

/** Baron Steal FC's own points, by week. */
const YOURS = [...MY_EARLIER_WEEKS, MY_WEEK3.liveTotal];

/** A week's perfect game: final once every series in it is. */
function perfectWeek(week: number, picks: PerfectPick[]): PerfectGameData {
  const series = [...(SERIES_BY_WEEK[week - 1] ?? [])];
  const yours = YOURS[week - 1];
  if (yours === undefined) throw new Error(`No points for Baron Steal FC in Week ${week}`);
  const players: PerfectPlayer[] = picks.map((pick) => ({ ...pick, id: playerId(pick.name), series: seriesFor(pick, week) }));
  return {
    week: weekLine(COMPETITION, week),
    weekNumber: week,
    final: series.every((s) => s.state === "final"),
    ...figuresOf(week),
    highestBy: TOP_MANAGER.id,
    yours,
    seriesTitle: weekSeries(week),
    players,
    series,
  };
}

/** Perfect game by week number, Weeks 1 to 3. */
export const PERFECT_WEEKS: ReadonlyMap<number, PerfectGameData> = new Map([...PERFECT_GAMES].map(([week, picks]) => [week, perfectWeek(week, picks)]));

/** Week 3 so far, as the picture shows it. */
export const PERFECT_WEEK3: PerfectGameData = (() => {
  const week3 = PERFECT_WEEKS.get(3);
  if (!week3) throw new Error("No Week 3 perfect game");
  return week3;
})();

/** The current week, where `/perfect-game` opens. */
export const PERFECT_LATEST_WEEK = Math.max(...PERFECT_WEEKS.keys());
