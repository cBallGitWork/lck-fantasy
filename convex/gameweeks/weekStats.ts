// Stats' counts (spec/12, Stats): each pick's gameweek counted as its points are stored (weekFigures.ts), and the
// season read back from those rows, with prices, form and owned; and each pick's points per series (#887).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalAction, internalMutation, internalQuery, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { goldLeadEarned, isQuickWin, type PlayerGameStats, type TeamGameStats } from "../scoring/game";
import type { StoredPickSeries } from "../stats/storedSeries";
import { pickKey, type Roster, type Squad, pickKeysOf } from "../squads/squad";
import { findSeason, isWeeklyMove, onSaleRows, pricedPickKey, priceRowsOf, pricesFor, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { sum } from "../../shared/sum";
import { gameweeksOf, splitStart } from "./gameweek";
import { linePointsOf } from "./linePoints";
import { storedWeekSeries } from "./pointsStore";
import { leftPicks, type ListedPick } from "./leftPicks";
import { pricedRoster, rosterGameweek } from "./seasonSchedule";
import { keyNow, renamedKeysAt } from "../world/splitHandle";
import type { PickStats, SeriesPoint } from "./weekStatsTable";
import { pickSeriesPoints, type PickSeries, type ScoringRules, type WeekGames } from "./weekPoints";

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

/** Each pick's counts over some managers' gameweek: everyone they hold, and everyone with a series in `games`. */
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
      linePoints: linePointsOf(series, rules),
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

/** Everyone with a final series in a gameweek, by `pickKey`, as its counts were last kept: who auto-subs are made on. */
export async function playedIn(ctx: QueryCtx, { season, gameweek }: { season: Id<"seasons">; gameweek: number }): Promise<Set<string>> {
  const row = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();
  return new Set(row?.picks.filter((pick) => pick.series > 0).map((pick) => pick.key));
}

/** A gameweek's series as `storedGameweek` reads them; only the final ones count. */
type WeekSeries = readonly { id: Id<"series">; row: Doc<"series">; startedAt: number; isFinal: boolean; picks: ReadonlyMap<string, StoredPickSeries> }[];

/** Each pick's points in each of a gameweek's final series, and each player on either team's `roster` who played none of it. */
export function seriesPointsOf(series: WeekSeries, codes: ReadonlyMap<Id<"teams">, string>, roster: Roster, rules: ScoringRules): SeriesPoint[] {
  return series.filter((one) => one.isFinal).flatMap(({ id, row, startedAt, picks }) => {
    const teams = row.teams.map((team) => codes.get(team));
    const opponentOf = (team: string | undefined) => {
      const other = teams.find((one) => one !== team);
      if (team === undefined || other === undefined) throw new Error(`Series ${id} has no other team for ${team ?? "a pick with no team"}.`);
      return other;
    };
    const firstGame = Math.min(...[...picks.values()].flatMap((one) => one.games.map((game) => game.gameNumber)));
    const played = [...picks].map(([key, one]): SeriesPoint => {
      const scored = pickSeriesPoints(one, rules);
      const shared = { key, series: id, startedAt, opponent: opponentOf(one.games[0]?.team ?? roster.get(key)?.teamId), started: one.games.some((game) => game.gameNumber === firstGame), points: scored.points };
      if ("wonSeries" in one) return { ...shared, champions: [] };
      const { games } = one;
      return {
        ...shared,
        champions: games.map((game) => game.champion),
        gamePoints: scored.games,
        gamesWon: games.map((game) => game.won),
        kda: [sum(games.map((game) => game.kills)), sum(games.map((game) => game.deaths)), sum(games.map((game) => game.assists))],
      };
    });
    const benched = [...roster]
      .filter(([key, pick]) => pick.role !== "coach" && teams.includes(pick.teamId) && !picks.has(key))
      .map(([key, pick]): SeriesPoint => ({ key, series: id, startedAt, opponent: opponentOf(pick.teamId), started: false, champions: [], points: 0 }));
    return [...played, ...benched];
  });
}

/** A gameweek's series points kept, in place of those before: a corrected series' replace its old ones, and an
 *  unchanged one writes nothing. */
export async function keepSeriesPoints(ctx: MutationCtx, week: { season: Id<"seasons">; gameweek: number }, points: readonly SeriesPoint[]): Promise<void> {
  const idOf = ({ key, series }: Pick<SeriesPoint, "key" | "series">) => `${series} ${key}`;
  const before = new Map((await ctx.db.query("seriesPoints").withIndex("by_gameweek", (q) => q.eq("season", week.season).eq("gameweek", week.gameweek)).collect()).map((row) => [idOf(row), row]));
  for (const point of points) {
    const row = { ...week, ...point };
    const old = before.get(idOf(point));
    before.delete(idOf(point));
    if (old === undefined) await ctx.db.insert("seriesPoints", row);
    else if (!sameSeriesPoint(old, point)) await ctx.db.replace(old._id, row);
  }
  for (const gone of before.values()) await ctx.db.delete(gone._id);
}

const sameSeriesPoint = (a: SeriesPoint, b: SeriesPoint): boolean =>
  a.startedAt === b.startedAt && a.opponent === b.opponent && a.started === b.started && a.points === b.points && a.champions.join() === b.champions.join() &&
  a.gamePoints?.join() === b.gamePoints?.join() && a.gamesWon?.join() === b.gamesWon?.join() && a.kda?.join() === b.kda?.join();

/** Every gameweek with points stored, in every season. */
export const weeksWithPoints = internalQuery({
  args: {},
  handler: async (ctx): Promise<{ season: Id<"seasons">; gameweek: number }[]> => {
    const weeks = await Promise.all((await ctx.db.query("seasons").collect()).map((season) => gameweeksOf(ctx, season._id)));
    return weeks.flat().filter((row) => row.pointsIn === true).map((row) => ({ season: row.season, gameweek: row.number }));
  },
});

/** A gameweek's series points and each pick's line points kept from its stored games, as storing its points keeps them. */
export const fillWeekSeries = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number() },
  handler: async (ctx, week): Promise<null> => {
    const { series, codes, rules, games } = await storedWeekSeries(ctx, week.season, week.gameweek);
    const { roster } = await marketAt(ctx, week.season, week.gameweek);
    await keepSeriesPoints(ctx, week, seriesPointsOf(series, codes, roster, rules));
    const stats = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", week.season).eq("gameweek", week.gameweek)).unique();
    if (stats !== null && stats.picks.some((pick) => pick.linePoints === undefined)) {
      await ctx.db.patch(stats._id, { picks: stats.picks.map((pick) => ({ ...pick, linePoints: linePointsOf(games.get(pick.key) ?? [], rules) })) });
    }
    return null;
  },
});

/** Series points (#887), and line points and a player's game points, results and K/D/A by series (#1021), kept for
 *  every gameweek stored before they were, a gameweek a run; run once by hand on each site, `npx convex run gameweeks/weekStats:fillSeriesPoints`. Run again, it writes nothing new. */
export const fillSeriesPoints = internalAction({
  args: {},
  handler: async (ctx): Promise<number> => {
    const weeks = await ctx.runQuery(internal.gameweeks.weekStats.weeksWithPoints, {});
    for (const week of weeks) await ctx.runMutation(internal.gameweeks.weekStats.fillWeekSeries, week);
    return weeks.length;
  },
});

/** One series of a pick's season, as his card reads it, with his price that gameweek; null where none is stored. */
export type PickSeriesPoints = Omit<SeriesPoint, "key"> & { gameweek: number; won: number | null };

/** A player's or coach's season by series, by his `pickKey`, oldest first, the same for everyone, signed in or not;
 *  null for a season not stored. */
export const seasonSeries = query({
  args: { ...seasonArgs, key: v.string() },
  handler: async (ctx, { competition, year, key }): Promise<PickSeriesPoints[] | null> => {
    const found = await findSeason(ctx, competition, year);
    if (found === null) return null;
    const season = found.season._id;
    const gameweeks = await gameweeksOf(ctx, season);
    const renamed = await renamedKeysAt(ctx, season, gameweeks, rosterGameweek(gameweeks, await now(ctx))?.number ?? 0);
    // A renamed player's series under his old handle are his too (#1241).
    const keys = new Set([key, ...[...renamed].flatMap(([old, current]) => (current === key ? [old] : []))]);
    const held = await Promise.all([...keys].map((one) => ctx.db.query("seriesPoints").withIndex("by_pick", (q) => q.eq("season", season).eq("key", one)).collect()));
    const rows = held.flat().sort((a, b) => a.startedAt - b.startedAt);
    const prices = (await priceRowsOf(ctx, season)).filter((row) => keys.has(pricedPickKey(row)));
    return rows.map(({ key: heldAs, gameweek, series, startedAt, opponent, started, champions, points, gamePoints, gamesWon, kda }) => ({
      gameweek, series, startedAt, opponent, started, champions, points, won: pricesFor(prices, gameweek).get(heldAs) ?? null,
      ...(gamePoints !== undefined && { gamePoints }), ...(gamesWon !== undefined && { gamesWon }), ...(kda !== undefined && { kda }),
    }));
  },
});

/** A player or coach as Stats lists him, whatever the span. */
export type StatsPick = ListedPick & {
  /** His price's last weekly move, in won; 0 for none since his split's first price. */
  move: number;
  /** Points per series over his last weeks with one (spec/02, Price moves); 0 before his first. */
  form: number;
  /** The share of managers who held him at the last deadline, 0 to 1; null before the first. */
  owned: number | null;
  /** His team in each gameweek played but not final yet, where he has moved since or, priced in it, has left
   *  after it: `teamId` is his team in the gameweek being picked for. */
  playedFor?: { gameweek: number; team: string }[];
  /** His price in won in each gameweek played but not final yet, where it has moved since: `won` is his price in the
   *  gameweek being picked for. */
  pricedFor?: { gameweek: number; won: number }[];
};

export interface SeasonStats {
  picks: StatsPick[];
  /** Each gameweek with a series counted, in order, and everyone with one: a forfeit's coaches have a series and no game. */
  weeks: { gameweek: number; picks: Omit<PickStats, "owners">[] }[];
}

/** The season's stats, the same for everyone, signed in or not; null for a season not stored. */
export const seasonStats = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<SeasonStats | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { season } = found;
    const gameweeks = await gameweeksOf(ctx, season._id);
    const { gameweek, picks: onSale } = await pricedRoster(ctx, args, season._id, gameweeks, await now(ctx));
    // A renamed player's weeks under his old handle read as the name he is on sale by now (#1241).
    const renamed = await renamedKeysAt(ctx, season._id, gameweeks, gameweek);
    const rows = (await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season._id)).collect()).map((row) => ({
      ...row,
      picks: row.picks.map((pick) => ({ ...pick, key: keyNow(renamed, pick.key) })),
    }));
    const ownedOf = ownedShares(rows.at(-1));
    const prices = await priceRowsOf(ctx, season._id);
    const picks: ListedPick[] = [...onSale, ...(await leftPicks(ctx, args, season._id, onSale, rows, prices, gameweek))];
    const moves = lastMoves(prices, gameweeks, gameweek);
    const playing = gameweeks.filter((one) => one.state !== "final" && one.number < gameweek).map(({ number }) => ({ number, rows: onSaleRows(prices, gameweeks, number) }));
    const newestFirst = [...rows].reverse().map((row) => new Map(row.picks.map((pick) => [pick.key, pick])));
    const formOf = (key: string) => {
      const weeks = newestFirst.flatMap((week) => week.get(key) ?? []).filter((week) => week.series > 0).slice(0, season.settings.prices.formWeeks);
      return weeks.length === 0 ? 0 : sum(weeks.map((week) => week.points)) / sum(weeks.map((week) => week.series));
    };
    return {
      picks: picks.map((pick) => {
        const key = pickKey(pick);
        const playedFor = playing.flatMap(({ number, rows }) => {
          // One who has left keeps the team a week still being played prices him on, so its series stay his (#1279).
          const row = rows.get(key);
          const team = row?.team ?? pick.teamId;
          return team === pick.teamId && (pick.left !== true || row === undefined) ? [] : [{ gameweek: number, team }];
        });
        const pricedFor = playing.flatMap(({ number, rows }) => {
          const won = rows.get(key)?.won ?? pick.won;
          return won === pick.won || won === null ? [] : [{ gameweek: number, won }];
        });
        return { ...pick, move: moves.get(key) ?? 0, form: formOf(key), owned: ownedOf(key), ...(playedFor.length > 0 && { playedFor }), ...(pricedFor.length > 0 && { pricedFor }) };
      }),
      weeks: rows.flatMap((row) => {
        const played = row.picks.filter((pick) => pick.series > 0).map(({ key, games, series, seriesWon, points, lines, linePoints }) => ({ key, games, series, seriesWon, points, lines, linePoints }));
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

/** What each price's newest row up to `gameweek` in its split moved it by, where a weekly move stored that row: an
 *  admin's team move at the price he had leaves his last move standing. */
function lastMoves(prices: readonly Doc<"prices">[], gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Map<string, number> {
  const newest = new Map<string, Doc<"prices">>();
  const moves = new Map<string, number>();
  if (gameweek === 0) return moves; // a season with no gameweek yet
  const from = splitStart(gameweeks, gameweek);
  for (const row of prices.filter((one) => one.fromGameweek >= from && one.fromGameweek <= gameweek).sort((a, b) => a.fromGameweek - b.fromGameweek)) {
    const key = pricedPickKey(row);
    const before = newest.get(key);
    const teamMoveAlone = row.setBy === "admin" && !isWeeklyMove(row) && row.won === before?.won;
    if (!teamMoveAlone) moves.set(key, isWeeklyMove(row) && before !== undefined ? row.won - before.won : 0);
    newest.set(key, row);
  }
  return moves;
}
