// What loads a season into a deployment, as a list of steps: the 2026 sim's, and a real one's (#893).
// The sim's snapshot (#624): the season, Oracle's Elixir's rows a match day at a time, each game's Leaguepedia
// page, as the run's feed trouble first sends them, that trouble for its presses to throw (simTrouble.ts), the
// clock set just before gameweek 1's deadline, and an alert for any game no series holds, dated by that clock. One list of steps for each, run by its script in scripts/ and in memory by its test, so both
// load it the same way. The data files stay out of convex/: the caller reads them and passes them in.
import type { FunctionReference } from "convex/server";
import { internal } from "../_generated/api";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { oeGames, type OeRow } from "../feeds/oraclesElixir";
import { LCK_2026_SIM, SIM_PLAN, simRows } from "../world/simSeason";
import { addTo } from "../../shared/addTo";
import type { SeasonFile } from "../world/season";
import { requireStageTeams } from "../world/stageTeams";
import { runStart } from "./clock";
import { withTrouble } from "./simTrouble";

/** One internal mutation to run, with its arguments and what it loads, for the script's progress. */
export type LoadStep = { label: string; fn: FunctionReference<"mutation", "internal">; args: Record<string, unknown> };

/** The steps that load the sim from Oracle's Elixir's `rows` and Leaguepedia's `pages`, by page
 *  key, in order. Throws on a sim game with no page, so a short snapshot is never loaded silently. */
export function simLoadSteps(rows: readonly OeRow[], pages: ReadonlyMap<string, unknown>): LoadStep[] {
  const played = simRows(SIM_PLAN, rows);
  for (const { gameId } of oeGames(played, SIM_PLAN.league)) {
    const key = leaguepediaGameKey(gameId);
    if (!pages.has(key)) throw new Error(`No Leaguepedia page ${key} in the snapshot.`);
  }
  // The file and pages as the run's feed trouble first sends them (simTrouble.ts).
  const sent = withTrouble(SIM_PLAN.feedTrouble, played, pages);
  const days = new Map<string, OeRow[]>();
  for (const row of sent.rows) {
    addTo(days, row.date!.slice(0, 10), row);
  }
  const games = oeGames(sent.rows, SIM_PLAN.league).filter(({ gameId }) => sent.pages.has(leaguepediaGameKey(gameId)));
  return [
    { label: "season", fn: internal.world.simSeason.loadSimSeason, args: {} },
    ...[...days].map(([day, dayRows]) => ({
      label: `Oracle's Elixir ${day}`,
      fn: internal.feeds.load.loadOracleElixir,
      args: { rows: dayRows, league: SIM_PLAN.league },
    })),
    ...games.map(({ gameId }) => {
      const key = leaguepediaGameKey(gameId);
      return { label: `Leaguepedia ${key}`, fn: internal.feeds.load.loadLeaguepedia, args: { gameId, key, payload: sent.pages.get(key), league: SIM_PLAN.league } };
    }),
    { label: "feed trouble", fn: internal.admin.simTrouble.storeTroubles, args: { troubles: sent.troubles } },
    { label: "clock", fn: internal.admin.clock.startSimClock, args: { at: runStart(LCK_2026_SIM.gameweeks.map((gameweek) => Date.parse(gameweek.deadline))) } },
    { label: "games in no series", fn: internal.feeds.settled.alertUnplacedGames, args: { competition: SIM_PLAN.league, year: SIM_PLAN.year } },
  ];
}

/** The run of test managers a closed test plays with, in data/testManagers.json (spec/10, The road to launch). */
const CLOSED_TEST_PLAN = "january";

/** A season's `schedule-<year>.json`, as far as its series are read. */
export interface ScheduleFile {
  series: readonly { start: string; teams: readonly string[]; bestOf: number }[];
}

/** What loads a real season from its file, and the lines that say so first: the season, its teams, and, while
 *  sign-up is closed, its test managers, who never play the public game (spec/15, Where). Every step can run
 *  again and change nothing. Refused for a file with made-up or finished weeks, such as the LCK's 2027 one, or with a bad list of a stage's teams. */
export function seasonLoadSteps(data: SeasonFile, schedule?: ScheduleFile): { about: string[]; steps: LoadStep[] } {
  const { competition: { name }, year, gameweeks, prices, settings } = data;
  const begun = gameweeks.filter((gameweek) => gameweek.state !== "toCome").map((gameweek) => gameweek.number);
  if (data.madeUp || begun.length > 0) {
    const why = [...(data.madeUp ? ["it is marked made up"] : []), ...(begun.length > 0 ? [`gameweeks ${begun.join(", ")} aren't still to come`] : [])];
    throw new Error(`The ${name}'s ${year} season file isn't a real season to load: ${why.join(", and ")}.`);
  }
  requireStageTeams(data);
  const codes = [...new Set(prices.flatMap(({ picks }) => picks.map((pick) => pick.team)))].sort();
  // Sign-up shut isn't enough: the week open now must be in a split marked a closed test, which the server checks (#1327).
  const closed = !settings.signUpOpen && data.splits.some((split) => split.closedTest === true);
  const testManagers = settings.signUpOpen ? "no test managers: its sign-up is open to everyone" : "no test managers: none of its splits is a closed test";
  return {
    about: [
      `the ${name}'s ${year} season: ${gameweeks.length} gameweeks, the first deadline ${gameweeks[0]!.deadline}`,
      `its ${codes.length} teams: ${codes.join(", ")}`,
      closed ? `its closed test's test managers (the ${CLOSED_TEST_PLAN} plan), if the week open now is in the closed test` : testManagers,
      ...(schedule ? [`its ${schedule.series.length} series, on a sim site alone: the real site reads the league's page`] : []),
    ],
    steps: [
      { label: "season", fn: internal.world.season.loadSeason, args: { data } },
      { label: "teams", fn: internal.world.teams.loadTeams, args: { competition: name, codes } },
      ...(closed
        ? [{ label: "test managers, signing up in batches", fn: internal.admin.testManagerStore.addTestManagers, args: { year, plan: CLOSED_TEST_PLAN, only: name, closedTestOnly: true } }]
        : []),
      ...(schedule
        ? [{ label: "schedule", fn: internal.feeds.schedule.storeSimSchedule, args: { competition: name, year, series: schedule.series.map(({ start, teams, bestOf }) => ({ startsAt: Date.parse(start), teams: [...teams], bestOf })) } }]
        : []),
    ],
  };
}
