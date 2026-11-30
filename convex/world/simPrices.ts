// The sim's prices (spec/15, The replay; Craig, 30 Nov 2026): spec/02's formula run with no hand
// edits. Split 1 is priced on 2025 alone; each later split on the split before (last season) and
// 2025 (the one before), on its own rosters. Everyone who plays a game in a split is priced at its
// start, on the team and in the role of his first game in it; a rookie the formula leaves unpriced
// takes the first-team floor. The sim has no academy players.
import { oeSeriesGame, type OeGame } from "../feeds/oraclesElixir";
import { pickSeriesPoints, type ScoringRules } from "../gameweeks/weekPoints";
import type { PlayerGameStats } from "../scoring/game";
import { firstPrices, type FirstPriceInput, type PriceLine, type PriceSettings } from "../squads/prices";
import { pickKey } from "../squads/squad";
import { teamGameStats } from "../stats/gameStats";
import type { SeasonFile } from "./season";
import { groupSeries } from "./series";

/** A split's line and each team's strength, by code, from its first prices: weekly form is priced on them. */
export type SplitPriceLine = NonNullable<SeasonFile["priceLines"]>[number];

/** Past games' points per series, by Oracle's Elixir id (a player's, or a team's for its coach), and
 *  each team's share of series won. Solo kills and steals score 0: the rows don't hold them. */
function pastRecord(games: readonly OeGame[], rules: ScoringRules) {
  const points = new Map<string, number[]>();
  const record = new Map<string, { won: number; played: number }>();
  const add = (id: string, x: number) => points.set(id, [...(points.get(id) ?? []), x]);
  for (const series of groupSeries(games.filter((g) => g.complete).map(oeSeriesGame)).series) {
    const winner = series.score[0] > series.score[1] ? series.teamIds[0] : series.teamIds[1];
    const players = new Map<string, PlayerGameStats[]>();
    for (const game of series.games) {
      for (const p of game.players) {
        const stats = { role: p.role, kills: p.kills, deaths: p.deaths, assists: p.assists, goldDiffAt15: p.goldDiffAt15, soloKills: 0, firstBlood: p.firstBloodKill, biggestMultikill: p.biggestMultikill, steals: 0 };
        players.set(p.playerId, [...(players.get(p.playerId) ?? []), stats]);
      }
    }
    for (const [id, list] of players) add(id, pickSeriesPoints({ games: list }, rules).points);
    for (const team of series.teamIds) {
      add(team, pickSeriesPoints({ games: series.games.map((g) => teamGameStats(g, team)), wonSeries: team === winner }, rules).points);
      const r = record.get(team) ?? { won: 0, played: 0 };
      record.set(team, { won: r.won + (team === winner ? 1 : 0), played: r.played + 1 });
    }
  }
  return { points, shares: new Map([...record].map(([team, r]) => [team, r.won / r.played])) };
}

/**
 * One split's first prices: everyone in `splitGames`, priced on `past` (last season first), each
 * team named by its code from `codeOf` (Oracle's Elixir team id to code). Returns the price rows and
 * the split's line.
 */
export function splitPrices(
  splitGames: readonly OeGame[],
  past: readonly (readonly OeGame[])[],
  codeOf: ReadonlyMap<string, string>,
  rules: ScoringRules,
  settings: PriceSettings,
): { picks: SeasonFile["prices"][number]["picks"]; line: PriceLine; teamShares: SplitPriceLine["teamShares"] } {
  const code = (team: string) => {
    const found = codeOf.get(team);
    if (found === undefined) throw new Error(`Team ${team} plays in the split but has no code in data.`);
    return found;
  };
  const records = past.map((games) => pastRecord(games, rules));
  const seasonPoints = (id: string) => records.map((r) => r.points.get(id) ?? []);

  const picks = new Map<string, FirstPriceInput & { row: SeasonFile["prices"][number]["picks"][number] }>();
  const teams = new Map<string, string>();
  for (const game of [...splitGames].sort((a, b) => a.startedAt - b.startedAt)) {
    for (const team of game.teams) {
      teams.set(code(team.teamId), team.teamId);
      const key = pickKey({ id: code(team.teamId), teamId: code(team.teamId), role: "coach" });
      if (!picks.has(key)) picks.set(key, { key, role: "coach", teamId: code(team.teamId), seasonPoints: seasonPoints(team.teamId), played: 0, row: { team: code(team.teamId), role: "coach", won: 0 } });
    }
    for (const p of game.players) {
      const key = pickKey({ id: p.playerName, teamId: code(p.teamId), role: p.role });
      if (!picks.has(key)) {
        picks.set(key, { key, role: p.role, teamId: code(p.teamId), seasonPoints: seasonPoints(p.playerId), played: 0, row: { team: code(p.teamId), role: p.role, handle: p.playerName, won: 0 } });
      }
      // Games for his first team in his first role: the most-played is its starter.
      const pick = picks.get(key)!;
      if (pick.teamId === code(p.teamId) && pick.role === p.role) pick.played++;
    }
  }

  const teamShares = new Map([...teams].map(([teamCode, oeId]) => [teamCode, records.map((r) => r.shares.get(oeId))]));
  const { prices, line } = firstPrices([...picks.values()], teamShares, settings);
  const shareOf = new Map(prices.map((p) => [picks.get(p.key)!.teamId, p.teamShare]));
  return {
    picks: prices.map((p) => ({ ...picks.get(p.key)!.row, won: p.won ?? settings.floor })),
    line,
    teamShares: [...shareOf].map(([team, share]) => ({ team, share })).sort((a, b) => a.team.localeCompare(b.team)),
  };
}
