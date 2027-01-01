// A gameweek's live games and its series to come (spec/11, Live; #515), read beside `playedGames`
// (myPoints.ts) and kept apart from it: a reading lands every minute, and only the small rows here are
// read again with it. Scored by the week's stored table, the same for every manager.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { feedName, knownTeams } from "../feeds/livePlayers";
import { liveLengthSeconds, livePlayerStats, liveTeamStats, type LiveReading } from "../feeds/liveWindow";
import { lineScores, scoreCoachGame, scorePlayerGame, total } from "../scoring/game";
import { coachKey, pickKey } from "../squads/squad";
import { withSettings } from "../world/gameweekSettings";
import { findSeason, seasonArgs } from "../world/season";
import { codesByOeId, teamCodesOf } from "../world/teams";
import { endOf, gameweeksOf } from "./gameweek";
import { shownInWeek } from "./listedSeries";
import type { PlayedGame } from "./myPoints";
import { scoringRulesOf, type ScoringRules } from "./weekPoints";

/** A pick's part in a live game: his team, his points so far and the lines that gave them. */
export type LivePick = Pick<PlayedGame, "points" | "lines" | "linePoints" | "player"> & { key: string; team: string };

/** A game being read: nothing before its first reading. */
export interface LiveGame {
  /** The feed's game id; a sim replay's is its Oracle's Elixir id. */
  id: string;
  state: Doc<"liveFrames">["state"];
  reading: null | { startedAt: number; lengthSeconds: number; finished: boolean; teams: string[]; picks: LivePick[] };
}

const weekArgs = { ...seasonArgs, gameweek: v.number() };

/** The week's season, its competition, its settings' table, when it starts and ends, and its row and the next's. */
async function weekOf(ctx: QueryCtx, name: string, year: number, number: number) {
  const found = await findSeason(ctx, name, year);
  if (found === null) return null;
  const gameweeks = await gameweeksOf(ctx, found.season._id);
  const row = gameweeks.find((one) => one.number === number);
  if (row === undefined) return null;
  const next = gameweeks.find((one) => one.number === number + 1) ?? null;
  return { ...found, row, next, rules: scoringRulesOf((await withSettings(ctx, found.season, row)).runsUnder.settings), from: row.deadline, end: endOf(next) };
}

/** The gameweek's games with a feed: those over, or those still being read, a feed that went down included.
 *  Asked apart, so each minute's reading reads only the games in play again. A game read in a later week, of a
 *  series stored before it, is game 1's week's, by its listing's games (`shownInWeek`, #1261). */
export const liveGames = query({
  args: { ...weekArgs, finished: v.boolean() },
  handler: async (ctx, { competition: name, year, gameweek, finished }): Promise<LiveGame[]> => {
    const week = await weekOf(ctx, name, year, gameweek);
    if (week === null) return [];
    const states: LiveGame["state"][] = finished ? ["finished"] : ["polling", "down"];
    const inState = (state: LiveGame["state"]) =>
      ctx.db.query("liveFrames").withIndex("by_season_state", (q) => q.eq("season", week.season._id).eq("state", state).gte("since", week.from).lt("since", week.end)).collect();
    const { shown, left } = await shownInWeek(ctx, week.row, week.next, await teamCodesOf(ctx, name));
    const gamesOf = (rows: readonly { games: { esportsGameId: string }[] }[]) => rows.flatMap(({ games }) => games.map((game) => game.esportsGameId));
    const leftIds = new Set(gamesOf(left));
    const gained = await Promise.all(
      gamesOf(shown.filter(({ startsAt }) => startsAt >= week.end)).map((id) => ctx.db.query("liveFrames").withIndex("by_esportsGameId", (q) => q.eq("esportsGameId", id)).collect()),
    );
    const rows = [
      ...(await Promise.all(states.map(inState))).flat().filter(({ esportsGameId }) => !leftIds.has(esportsGameId)),
      ...gained.flat().filter((one) => one.season === week.season._id && states.includes(one.state)),
    ];
    const codes = codesByOeId(name);
    return rows.map(({ esportsGameId: id, state, reading }) => ({ id, state, reading: reading === null ? null : scoredReading(reading, codes, week.rules) }));
  },
});

/** A reading scored for each pick in it, by the handle his picks use: a team we don't know has none. */
function scoredReading(reading: LiveReading, codes: ReadonlyMap<string, string>, rules: ScoringRules): NonNullable<LiveGame["reading"]> {
  const teams = knownTeams(reading, codes);
  const picks = teams.flatMap(({ teamId, code, players }): LivePick[] => {
    const coach = scoreCoachGame(liveTeamStats(reading, teamId), rules.coach);
    return [
      { key: coachKey(code), team: code, points: total(coach), ...lineScores(coach) },
      ...players.map((player) => {
        const stats = livePlayerStats(reading, player.participantId);
        const lines = scorePlayerGame(stats, rules.player);
        return {
          key: pickKey({ id: player.handle ?? feedName(player.name, code), teamId: code, role: player.role }), team: code, points: total(lines), ...lineScores(lines),
          player: { role: player.role, champion: player.champion, kda: [stats.kills, stats.deaths, stats.assists] as [number, number, number], multikill: stats.biggestMultikill },
        };
      }),
    ];
  });
  return { startedAt: reading.startedAt ?? reading.lastFrameAt, lengthSeconds: liveLengthSeconds(reading), finished: reading.finished, teams: teams.map(({ code }) => code), picks };
}

/** A series on the week's schedule: its sides by code, null for one not known yet, and its feed's games. */
export interface WeekSeries {
  id: string;
  teams: (string | null)[];
  startsAt: number;
  /** Games won by each side as the league page has them, and the most it can go to. */
  wins?: number[];
  bestOf?: number;
  /** Over, or its hours are up: nothing in it is live any more. */
  over: boolean;
  games: { id: string; number: number }[];
}

/** The gameweek's series as lolesports.com's league page lists them, each in game 1's week (`shownInWeek`, #1261). The sim reads no page: its own are its
 *  season's stored games its clock hasn't reached, of which only the teams and the start are told, and a real season's
 *  on it are its schedule file's (`storeSimSchedule`). */
export const weekSchedule = query({
  args: weekArgs,
  handler: async (ctx, { competition: name, year, gameweek }): Promise<WeekSeries[]> => {
    const week = await weekOf(ctx, name, year, gameweek);
    if (week === null) return [];
    const codes = await teamCodesOf(ctx, name);
    const { shown } = await shownInWeek(ctx, week.row, week.next, codes);
    const listed = shown.map(({ matchId, teams, startsAt, wins, bestOf, state, games }) => ({
      id: matchId, teams: teams ?? [null, null], startsAt, wins, bestOf, over: state === "stopped", games: games.map((game) => ({ id: game.esportsGameId, number: game.number })),
    }));
    if (isSim()) {
      const at = await now(ctx);
      const games = await ctx.db.query("games").withIndex("by_startedAt", (q) => q.gte("startedAt", Math.max(week.from, at + 1)).lt("startedAt", week.end)).collect();
      const stored = games
        // A remade game 1 is in no series (`groupSeries` drops it), so only its replay is listed.
        .filter((game) => game.gameNumber === 1 && game.series !== undefined && codes.has(game.blue.team) && codes.has(game.red.team))
        .map((game) => ({ id: game.oeId, teams: [codes.get(game.blue.team)!, codes.get(game.red.team)!], startsAt: game.startedAt, over: false, games: [] }));
      return [...stored, ...listed];
    }
    return listed;
  },
});
