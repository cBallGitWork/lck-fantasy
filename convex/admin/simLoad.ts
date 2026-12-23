// The 2026 sim's snapshot loaded into a deployment (#624): the season, Oracle's Elixir's rows a match
// day at a time, each game's Leaguepedia page, the clock set just before gameweek 1's deadline, and an alert
// for any game no series holds, which is dated by that clock. One list
// of steps, run by scripts/load-sim.mjs on staging and by admin/sim.test.ts in memory, so both load
// it the same way. The data files stay out of convex/: the caller reads them and passes them in.
import type { FunctionReference } from "convex/server";
import { internal } from "../_generated/api";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { oeGames, type OeRow } from "../feeds/oraclesElixir";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { addTo } from "../../shared/addTo";
import { runStart } from "./clock";

/** One internal mutation to run, with its arguments and what it loads, for the script's progress. */
export type SimLoadStep = { label: string; fn: FunctionReference<"mutation", "internal">; args: Record<string, unknown> };

/** The steps that load the sim from Oracle's Elixir's `rows` and Leaguepedia's `pages`, by page
 *  key, in order. Throws on a sim game with no page, so a short snapshot is never loaded silently. */
export function simLoadSteps(rows: readonly OeRow[], pages: ReadonlyMap<string, unknown>): SimLoadStep[] {
  const played = simRows(SIM_PLAN, rows);
  const days = new Map<string, OeRow[]>();
  for (const row of played) {
    addTo(days, row.date!.slice(0, 10), row);
  }
  const games = oeGames(played, SIM_PLAN.league);
  return [
    { label: "season", fn: internal.world.simSeason.loadSimSeason, args: {} },
    ...[...days].map(([day, dayRows]) => ({
      label: `Oracle's Elixir ${day}`,
      fn: internal.feeds.load.loadOracleElixir,
      args: { rows: dayRows, league: SIM_PLAN.league },
    })),
    ...games.map(({ gameId }) => {
      const key = leaguepediaGameKey(gameId);
      if (!pages.has(key)) throw new Error(`No Leaguepedia page ${key} in the snapshot.`);
      return { label: `Leaguepedia ${key}`, fn: internal.feeds.load.loadLeaguepedia, args: { gameId, key, payload: pages.get(key), league: SIM_PLAN.league } };
    }),
    { label: "clock", fn: internal.admin.clock.startSimClock, args: { at: runStart(LCK_2026_SIM.gameweeks.map((gameweek) => Date.parse(gameweek.deadline))) } },
    { label: "games in no series", fn: internal.feeds.settled.alertUnplacedGames, args: { competition: SIM_PLAN.league, year: SIM_PLAN.year } },
  ];
}
