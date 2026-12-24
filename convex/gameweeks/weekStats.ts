// Stats' counts (spec/12, Stats): each pick's gameweek counted as its points are stored (weekFigures.ts), and the
// season read back from those rows, with prices, form and owned.
import type { Doc, Id } from "../_generated/dataModel";
import { query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { goldLeadEarned, isQuickWin, type PlayerGameStats, type TeamGameStats } from "../scoring/game";
import { pickKey, type Squad, pickKeysOf } from "../squads/squad";
import { findSeason, pricedPickKey, priceRowsOf, seasonArgs } from "../world/season";
import { sum } from "../../shared/sum";
import { gameweeksOf } from "./gameweek";
import { pricedRoster, type RosterPick } from "./seasonSchedule";
import type { PickStats } from "./weekStatsTable";
import type { PickSeries, ScoringRules, WeekGames } from "./weekPoints";

/** A quadra or a penta counts as Quadra+. */
const QUADRA = 4;

/** A player's game's counts, by Stats' line. */
const playerLines = (game: PlayerGameStats, { player }: ScoringRules): Record<string, number> => ({
  kills: game.kills,
  deaths: game.deaths,
  assists: game.assists,
  gd15: Number(goldLeadEarned(game, player.goldLeadAt.atMinutes)),
  soloKills: game.soloKills,
  firstBlood: Number(game.firstBlood),
  deathless: Number(game.deaths === 0),
  quadra: Number(game.biggestMultikill >= QUADRA),
  steals: game.steals,
});

/** A coach's game's counts: the games his team took each line in. */
const coachLines = (game: TeamGameStats, { coach }: ScoringRules): Record<string, number> => ({
  firstTower: Number(game.firstTower),
  drakes: Number(game.drakes > game.opponent.drakes),
  barons: Number(game.barons > game.opponent.barons),
  elders: Number(game.elders > game.opponent.elders),
  quickWins: Number(isQuickWin(game, coach.quickWin.underMinutes)),
});

const linesOf = (one: PickSeries, rules: ScoringRules) =>
  "wonSeries" in one ? one.games.map((game) => coachLines(game, rules)) : one.games.map((game) => playerLines(game, rules));

/** Each pick's counts over some managers' gameweek: everyone they hold, and everyone with a game in `games`. */
export function countStats(squads: readonly Squad[], games: WeekGames, points: ReadonlyMap<string, number>, rules: ScoringRules): PickStats[] {
  const owners = new Map<string, number>();
  for (const squad of squads) for (const key of pickKeysOf(squad)) owners.set(key, (owners.get(key) ?? 0) + 1);
  return [...new Set([...owners.keys(), ...games.keys()])].map((key) => {
    const series = games.get(key) ?? [];
    const lines: Record<string, number> = {};
    for (const [line, count] of series.flatMap((one) => linesOf(one, rules)).flatMap(Object.entries<number>)) if (count > 0) lines[line] = (lines[line] ?? 0) + count;
    const isCoach = series.some((one) => "wonSeries" in one);
    return {
      key,
      owners: owners.get(key) ?? 0,
      games: sum(series.map((one) => one.games.length)),
      series: series.length,
      ...(isCoach && { seriesWon: series.filter((one) => "wonSeries" in one && one.wonSeries).length }),
      points: points.get(key) ?? 0,
      lines,
    };
  });
}

/** Every page's counts in one: the owners added up, the games the last page's, the newest read. */
export function addStats(pages: readonly PickStats[][]): PickStats[] {
  const rows = new Map((pages.at(-1) ?? []).map((row) => [row.key, { ...row, owners: 0 }]));
  for (const { key, owners } of pages.flat()) {
    const row = rows.get(key) ?? { key, owners: 0, games: 0, series: 0, points: 0, lines: {} };
    rows.set(key, { ...row, owners: row.owners + owners });
  }
  return [...rows.values()];
}

/** A gameweek's counts kept, in place of those before. */
export async function keepStats(ctx: MutationCtx, week: { season: Id<"seasons">; gameweek: number }, managers: number, picks: PickStats[]): Promise<void> {
  const before = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", week.season).eq("gameweek", week.gameweek)).unique();
  if (before === null) await ctx.db.insert("weekStats", { ...week, managers, picks });
  else await ctx.db.replace(before._id, { ...week, managers, picks });
}

/** A player or coach as Stats lists him, whatever the span. */
export type StatsPick = RosterPick & {
  /** His price's last weekly move, in won; 0 for none since his split's first price. */
  move: number;
  /** Points per series over his last weeks with one (spec/02, Price moves); 0 before his first. */
  form: number;
  /** The share of managers who held him at the last deadline, 0 to 1; null before the first. */
  owned: number | null;
};

export interface SeasonStats {
  picks: StatsPick[];
  /** Each gameweek with a game counted, in order. */
  weeks: { gameweek: number; picks: Omit<PickStats, "owners">[] }[];
}

/** The season's stats, the same for everyone, signed in or not; null for a season not stored. */
export const seasonStats = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<SeasonStats | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { season } = found;
    const { gameweek, picks } = await pricedRoster(ctx, args, season._id, await gameweeksOf(ctx, season._id), await now(ctx));
    const rows = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season._id)).collect();
    const ownedOf = ownedShares(rows.at(-1));
    const moves = await lastMoves(ctx, season._id, gameweek);
    const newestFirst = [...rows].reverse().map((row) => new Map(row.picks.map((pick) => [pick.key, pick])));
    const formOf = (key: string) => {
      const weeks = newestFirst.flatMap((week) => week.get(key) ?? []).filter((week) => week.series > 0).slice(0, season.settings.prices.formWeeks);
      return weeks.length === 0 ? 0 : sum(weeks.map((week) => week.points)) / sum(weeks.map((week) => week.series));
    };
    return {
      picks: picks.map((pick) => {
        const key = pickKey(pick);
        return { ...pick, move: moves.get(key) ?? 0, form: formOf(key), owned: ownedOf(key) };
      }),
      weeks: rows.flatMap((row) => {
        const played = row.picks.filter((pick) => pick.games > 0).map(({ key, games, series, seriesWon, points, lines }) => ({ key, games, series, seriesWon, points, lines }));
        return played.length === 0 ? [] : [{ gameweek: row.gameweek, picks: played }];
      }),
    };
  },
});

/** Each pick's share of the managers who held him at a gameweek's deadline, 0 to 1, from that week's counts; null before the first. */
export function ownedShares(week: Doc<"weekStats"> | null | undefined): (key: string) => number | null {
  const owners = new Map(week?.picks.map((pick) => [pick.key, pick.owners]));
  return (key) => (!week || week.managers === 0 ? null : (owners.get(key) ?? 0) / week.managers);
}

/** What each price's newest row up to `gameweek` moved it by, where a weekly move stored that row. */
async function lastMoves(ctx: QueryCtx, season: Id<"seasons">, gameweek: number): Promise<Map<string, number>> {
  const newest = new Map<string, Doc<"prices">>();
  const moves = new Map<string, number>();
  for (const row of (await priceRowsOf(ctx, season)).filter((one) => one.fromGameweek <= gameweek).sort((a, b) => a.fromGameweek - b.fromGameweek)) {
    const key = pricedPickKey(row);
    const before = newest.get(key);
    moves.set(key, row.setBy === "move" && before !== undefined ? row.won - before.won : 0);
    newest.set(key, row);
  }
  return moves;
}
