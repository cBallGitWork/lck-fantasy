// The sim's prices (spec/02, The formula; spec/10, The road to launch; Craig, 30 Nov 2026, #399):
// each split starts on the formula's prices, with no hand edits. Split 1 runs on 2025 alone; Split 2
// on 2026's Split 1 (last season) and 2025 (the one before). Everyone who plays a game in a split is
// priced at its start, on the team of his first game in it, a coach by his team; a rookie under the
// formula's series takes the floor, and the sim has no academy players. Scored with the season's own
// table on Oracle's Elixir's rows alone: solo kills and steals score 0, as the rows don't hold them.
import { oeSeriesGame, type OeGame } from "../feeds/oraclesElixir";
import { scoreCoachGame, scorePlayerGame, total } from "../scoring/game";
import { coachSeriesPoints, playerSeriesPoints } from "../scoring/series";
import { playerGameStats, teamGameStats } from "../stats/gameStats";
import { firstPrices, type FirstPriceInput, type PriceLine } from "../squads/prices";
import { COACH_KEY_PREFIX, coachKey, playerKey, type Role } from "../squads/squad";
import { groupSeries } from "./series";
import type { SeasonFile } from "./season";

type Settings = SeasonFile["settings"];
type PricedPick = SeasonFile["prices"][number]["picks"][number];
/** A split's line and each team's strength, by code, from its first prices: weekly form is priced on them. */
export type SplitPriceLine = NonNullable<SeasonFile["priceLines"]>[number];

/** One season's scores: each pick's points in each series it played, keyed as `pickKey` keys them (a
 *  player here by his Oracle's Elixir id, a coach by his team's code), and each team's series won and
 *  played, teams by code. */
interface SeasonScores {
  points: Map<string, number[]>;
  record: Map<string, { won: number; played: number }>;
}

/** Oracle's Elixir's ids across years: each team's code by any id it has had, and a player's id this
 *  year by an earlier year's, where the file gave him a new one. */
export interface SimIds {
  teams: ReadonlyMap<string, string>;
  players: ReadonlyMap<string, string>;
}

/** A team's code from any id it has had; a team with none is said so. */
function codeOf(ids: SimIds, oeId: string): string {
  const code = ids.teams.get(oeId);
  if (code === undefined) throw new Error(`Team ${oeId} has no team code in data: add it to the competition's teams.json.`);
  return code;
}

/** A player's id as the scores key him: this year's, for one the file gave a new one. */
export const playerIdOf = (ids: SimIds, playerId: string): string => ids.players.get(playerId) ?? playerId;

/** `games` scored as series with the season's table. A game the file marks partial is left out. */
export function seasonScores(games: readonly OeGame[], ids: SimIds, scoring: Settings["scoring"]): SeasonScores {
  const points = new Map<string, number[]>();
  const record = new Map<string, { won: number; played: number }>();
  const add = <V>(map: Map<string, V>, key: string, fallback: V, change: (held: V) => V) => map.set(key, change(map.get(key) ?? fallback));
  for (const series of groupSeries(games.filter((g) => g.complete).map(oeSeriesGame)).series) {
    const perPick = new Map<string, number[]>();
    for (const game of series.games) {
      for (const p of game.players) {
        const stats = playerGameStats(game, p, new Map([[p.participantId, { soloKills: 0, steals: 0 }]]));
        add(perPick, playerKey(playerIdOf(ids, p.playerId)), [], (xs) => [...xs, total(scorePlayerGame(stats, scoring.player))]);
      }
      for (const team of game.teams) {
        add(perPick, coachKey(codeOf(ids, team.teamId)), [], (xs) => [...xs, total(scoreCoachGame(teamGameStats(game, team.teamId), scoring.coach))]);
      }
    }
    const winner = codeOf(ids, series.teamIds[series.score[0] > series.score[1] ? 0 : 1]);
    for (const code of series.teamIds.map((teamId) => codeOf(ids, teamId))) {
      add(record, code, { won: 0, played: 0 }, (r) => ({ won: r.won + (code === winner ? 1 : 0), played: r.played + 1 }));
    }
    for (const [key, gamePoints] of perPick) {
      const seriesPoints = key.startsWith(COACH_KEY_PREFIX)
        ? coachSeriesPoints(gamePoints, key === coachKey(winner), scoring.series)
        : playerSeriesPoints(gamePoints, scoring.series);
      add(points, key, [], (xs) => [...xs, seriesPoints]);
    }
  }
  return { points, record };
}

/** Each of `codes`' share of series won in each season, as the formula's team strength takes them;
 *  undefined in a season it didn't play. */
export function seasonTeamShares(seasons: readonly SeasonScores[], codes: readonly string[]): Map<string, (number | undefined)[]> {
  return new Map(
    codes.map((code) => [
      code,
      seasons.map(({ record }) => {
        const r = record.get(code);
        return r === undefined ? undefined : r.won / r.played;
      }),
    ]),
  );
}

/** A split's picks: everyone who plays a game in it, on the team and in the role of his first game,
 *  and the series he played for that team in it (the most-played in a role is its starter). */
function splitPicks(games: readonly OeGame[], ids: SimIds) {
  const picks = new Map<string, { role: Role; code: string; handle?: string; series: Set<string> }>();
  for (const series of groupSeries(games.map(oeSeriesGame)).series) {
    const id = series.games[0]!.gameId;
    for (const game of series.games) {
      for (const team of game.teams) {
        const code = codeOf(ids, team.teamId);
        const coach = picks.get(coachKey(code)) ?? { role: "coach", code, series: new Set<string>() };
        picks.set(coachKey(code), coach);
        coach.series.add(id);
      }
      for (const p of game.players) {
        const code = codeOf(ids, p.teamId);
        const pick = picks.get(playerKey(p.playerId)) ?? { role: p.role, code, handle: p.playerName, series: new Set<string>() };
        picks.set(playerKey(p.playerId), pick);
        if (pick.code === code) pick.series.add(id);
      }
    }
  }
  return picks;
}

/**
 * A split's first prices: the formula over `past` (each season's games, last season first) for
 * everyone who plays one of `splitGames`. A rookie, under the formula's series, takes the floor.
 * Returns the price rows, and the split's line and team strengths.
 */
export function splitPrices(
  splitGames: readonly OeGame[],
  past: readonly (readonly OeGame[])[],
  ids: SimIds,
  settings: Settings,
): { picks: PricedPick[]; line: PriceLine; teamShares: SplitPriceLine["teamShares"] } {
  const seasons = past.map((games) => seasonScores(games, ids, settings.scoring));
  const picks = splitPicks(splitGames, ids);
  const inputs: FirstPriceInput[] = [...picks].map(([key, pick]) => ({
    key,
    role: pick.role,
    teamId: pick.code,
    seasonPoints: seasons.map((s) => s.points.get(key) ?? []),
    played: pick.series.size,
  }));
  const teamShares = seasonTeamShares(seasons, [...new Set([...picks.values()].map((p) => p.code))]);
  const { prices, line } = firstPrices(inputs, teamShares, settings.prices);
  const shareOf = new Map(prices.map(({ key, teamShare }) => [picks.get(key)!.code, teamShare]));
  return {
    picks: prices.map(({ key, won }) => {
      const { role, code, handle } = picks.get(key)!;
      return { team: code, role, ...(handle === undefined ? {} : { handle }), won: won ?? settings.prices.floor };
    }),
    line,
    teamShares: [...shareOf].map(([team, share]) => ({ team, share })).sort((a, b) => a.team.localeCompare(b.team)),
  };
}
