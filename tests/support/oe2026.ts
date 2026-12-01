// The LCK's 2026 as data/lck/2026 holds it (Oracle's Elixir's rows), for the sim's tests and the
// backtests. Kept out of convex/, so the 4 MB file never rides in a Convex module.
import fileText from "../../data/lck/2026/oe-2026-lck.csv?raw";
import { oeGames, oeSeriesGame, parseOeCsv } from "../../convex/feeds/oraclesElixir";
import { scoreCoachGame, scorePlayerGame, total, type CoachTable, type PlayerTable } from "../../convex/scoring/game";
import { coachSeriesPoints, playerSeriesPoints, type SeriesRules } from "../../convex/scoring/series";
import type { Role } from "../../convex/squads/squad";
import { teamGameStats } from "../../convex/stats/gameStats";
import { groupSeries } from "../../convex/world/series";

export const OE_2026_ROWS = parseOeCsv(fileText);
export const OE_2026_GAMES = oeGames(OE_2026_ROWS, "LCK");

export interface Pick2026 {
  key: string;
  name: string;
  role: Role;
  teamId: string;
}

export interface SeriesScore {
  key: string;
  endedAt: number;
  points: number;
}

/**
 * 2026's finished series scored with the game's own code on the tables given: every pick, his points
 * in each series, and each team's series won share. Solo kills and steals score 0, as the rows don't
 * hold them.
 */
export function scored2026(tables: { player: PlayerTable; coach: CoachTable; series: SeriesRules }) {
  const picks = new Map<string, Pick2026>();
  const scores: SeriesScore[] = [];
  const record = new Map<string, { won: number; played: number }>();
  for (const series of groupSeries(OE_2026_GAMES.filter((g) => g.complete).map(oeSeriesGame)).series) {
    const perPick = new Map<string, number[]>();
    const add = (key: string, points: number) => perPick.set(key, [...(perPick.get(key) ?? []), points]);
    for (const game of series.games) {
      for (const p of game.players) {
        const key = `player:${p.playerId}`;
        picks.set(key, { key, name: p.playerName, role: p.role, teamId: p.teamId });
        const stats = { role: p.role, kills: p.kills, deaths: p.deaths, assists: p.assists, goldLeadAt: p.goldLeadAt, soloKills: 0, firstBlood: p.firstBlood, biggestMultikill: p.biggestMultikill, steals: 0 };
        add(key, total(scorePlayerGame(stats, tables.player)));
      }
      for (const team of game.teams) {
        const key = `coach:${team.teamId}`;
        picks.set(key, { key, name: team.teamName, role: "coach", teamId: team.teamId });
        add(key, total(scoreCoachGame(teamGameStats(game, team.teamId), tables.coach)));
      }
    }
    const winner = series.score[0]! > series.score[1]! ? series.teamIds[0] : series.teamIds[1];
    for (const teamId of series.teamIds) {
      const r = record.get(teamId) ?? { won: 0, played: 0 };
      record.set(teamId, { won: r.won + (teamId === winner ? 1 : 0), played: r.played + 1 });
    }
    for (const [key, points] of perPick) {
      const isCoach = key.startsWith("coach:");
      scores.push({ key, endedAt: series.endedAt, points: isCoach ? coachSeriesPoints(points, key === `coach:${winner}`, tables.series) : playerSeriesPoints(points, tables.series) });
    }
  }
  return { picks: [...picks.values()], scores, teamShares: new Map([...record].map(([id, r]) => [id, [r.won / r.played]])) };
}
