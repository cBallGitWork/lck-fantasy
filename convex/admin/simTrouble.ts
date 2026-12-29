// The feed trouble a sim run throws at the game (spec/15, Feed trouble), from data/lck/2026/sim-plan.json's
// `feedTrouble`: stats that land late, stats that land wrong and are then corrected, a game remade, a series
// moved into the next week, players changing teams mid-split, and the live feed dropping mid-series and coming
// back. Each goes through the path real trouble takes (the loads, the remake's grouping, an admin's player move,
// the live reader), so points and ranks must still end up right: the sim's check holds every week to the
// backtest's scorer (seasonCheck.ts).
import { ConvexError, v, type Infer } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { loadOeRows, loadPage } from "../feeds/load";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { oeDate, rowStart, type OeRow } from "../feeds/oraclesElixir";
import { pairKey, sameMatchDay } from "../world/series";
import { SIM_PLAN } from "../world/simSeason";
import { addTo } from "../../shared/addTo";
import { MS_PER_DAY, MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { requireSim } from "./clock";
import { movePlayerFor, type PlayerMoveRefusal } from "./playerMoves";
import { simTroubleFields } from "./simTroubleTables";

/** sim-plan.json's `feedTrouble`: each `at` an ISO moment, each game Oracle's Elixir's id. */
export interface SimTroublePlan {
  note?: string;
  lateStats: { game: string; at: string };
  corrected: { game: string; player: string; assists: number; at: string };
  remade: { game: string };
  moved: { game: string; days: number; at: string };
  playerMoves: { moves: { handle: string; team: string }[]; at: string };
  feedDrop: { game: string };
}

/** How long before the replay a remade game ends: the gap between two of a series' games. */
const REMAKE_GAP_MS = 10 * MS_PER_MINUTE;
/** What a remade game's id adds to the id of the game replayed after it. */
const REMADE_ID = "-remade";

const trouble = v.object(simTroubleFields);
export type Trouble = Infer<typeof trouble>;

/** The load with the plan's trouble in it: the rows as the file first sends them (one player's assists wrong,
 *  the remade game before its replay), the Leaguepedia pages loaded with them (the late one held back), and the
 *  trouble each press throws. Only trouble whose game is in `rows` is thrown, so a load of a few weeks throws
 *  what falls in them; a plan naming a game wrongly is refused. */
export function withTrouble(plan: SimTroublePlan, rows: readonly OeRow[], pages: ReadonlyMap<string, unknown>): { rows: OeRow[]; pages: Map<string, unknown>; troubles: Trouble[] } {
  const games = new Map<string, OeRow[]>();
  for (const row of rows) addTo(games, row.gameid!, row);
  const has = (game: string) => games.has(game);
  const troubles: Trouble[] = [];
  let sent = [...rows];
  const left = new Map(pages);

  const { corrected, lateStats, remade, moved, playerMoves, feedDrop } = plan;
  if (has(corrected.game)) {
    const right = games.get(corrected.game)!;
    const his = right.filter((row) => row.playername === corrected.player);
    if (his.length !== 1 || his[0]!.assists === String(corrected.assists)) throw new Error(`Game ${corrected.game} has no one row of ${corrected.player} to get wrong.`);
    sent = sent.map((row) => (row === his[0] ? { ...row, assists: String(corrected.assists) } : row));
    troubles.push({ label: `corrected ${corrected.game}`, at: Date.parse(corrected.at), rows: right });
  }
  if (has(lateStats.game)) {
    const key = leaguepediaGameKey(lateStats.game);
    if (!left.has(key)) throw new Error(`No Leaguepedia page ${key} to land late.`);
    troubles.push({ label: `lateStats ${lateStats.game}`, at: Date.parse(lateStats.at), page: { gameId: lateStats.game, key, payload: left.get(key) } });
    left.delete(key);
  }
  if (has(remade.game)) sent.push(...remadeRows(games.get(remade.game)!));
  if (has(moved.game)) {
    const shift = moved.days * MS_PER_DAY;
    const series = seriesRows(games, moved.game).map((row) => ({ ...row, date: oeDate(rowStart(row) + shift) }));
    troubles.push({ label: `moved ${moved.game}`, at: Date.parse(moved.at), rows: series });
  }
  troubles.push({ label: `playerMoves ${playerMoves.moves.map((move) => `${move.handle} to ${move.team}`).join(", ")}`, at: Date.parse(playerMoves.at), moves: playerMoves.moves });
  if (has(feedDrop.game)) troubles.push({ label: `feedDrop ${feedDrop.game}`, game: feedDrop.game });
  return { rows: sent, pages: left, troubles };
}

/** A remade game: the game itself played once more just before it, under an id of its own, so the grouping
 *  takes the later as the remake's replay and the first scores for nobody (spec/11, Live). */
function remadeRows(rows: readonly OeRow[]): OeRow[] {
  const [first] = rows;
  const ends = rowStart(first!) - REMAKE_GAP_MS;
  const date = oeDate(ends - Number(first!.gamelength) * MS_PER_SECOND);
  return rows.map((row) => ({ ...row, gameid: `${row.gameid}${REMADE_ID}`, date }));
}

/** The rows of every game of `game`'s series: its pair's games on its match day. */
function seriesRows(games: ReadonlyMap<string, OeRow[]>, game: string): OeRow[] {
  const pairOf = (rows: readonly OeRow[]) => pairKey([...new Set(rows.map((row) => row.teamid!))].slice(0, 2) as [string, string]);
  const named = games.get(game)!;
  const [pair, start] = [pairOf(named), rowStart(named[0]!)];
  return [...games.values()].filter((rows) => pairOf(rows) === pair && sameMatchDay(rowStart(rows[0]!), start)).flat();
}

/** The load's step that stores a run's trouble, any left from a run before replaced. */
export const storeTroubles = internalMutation({
  args: { troubles: v.array(trouble) },
  handler: async (ctx, { troubles }): Promise<null> => {
    requireSim();
    for (const old of await ctx.db.query("simTroubles").collect()) await ctx.db.delete(old._id);
    for (const one of troubles) await ctx.db.insert("simTroubles", one);
    return null;
  },
});

/** A press's trouble: each not yet thrown whose moment the clock has reached by `to`, in order. A move of players
 *  waits while the deadline before has its prices still to move, as an admin's would, until the press's end
 *  (sim.ts's `finishPress`), once they have. */
export async function throwTroubles(ctx: MutationCtx, to: number): Promise<void> {
  const due = (await ctx.db.query("simTroubles").collect()).filter((one) => one.at !== undefined && one.at <= to && one.thrown !== true);
  for (const one of due.sort((a, b) => a.at! - b.at!)) {
    if (await throwTrouble(ctx, one)) await ctx.db.patch(one._id, { thrown: true });
  }
}

/** Throws one; false when it must wait. Trouble a final gameweek would keep out is a plan that can't be played, said so. */
async function throwTrouble(ctx: MutationCtx, one: Doc<"simTroubles">): Promise<boolean> {
  const league = SIM_PLAN.league;
  const refused = () => new Error(`The sim's trouble "${one.label}" lands in a final gameweek, so it can't be thrown: fix data/lck/2026/sim-plan.json.`);
  if (one.rows !== undefined && (await loadOeRows(ctx, one.rows, league)).kept.length > 0) throw refused();
  if (one.page !== undefined && (await loadPage(ctx, { ...one.page, league })).kept) throw refused();
  for (const move of one.moves ?? []) {
    try {
      await movePlayerFor(ctx, { competition: league, year: SIM_PLAN.year, ...move });
    } catch (e) {
      if (e instanceof ConvexError && (e.data as PlayerMoveRefusal).rule === "pricesMoving") return false;
      throw e;
    }
  }
  return true;
}

/** Whether the replay of the game `esportsGameId` drops its feed. */
export async function dropsFeed(ctx: QueryCtx, esportsGameId: string): Promise<boolean> {
  return (await ctx.db.query("simTroubles").collect()).some((one) => one.game === esportsGameId);
}
