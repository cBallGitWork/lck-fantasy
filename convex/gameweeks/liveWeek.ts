// A gameweek's live games and its series to come (spec/11, Live; #515), read beside `playedGames`
// (myPoints.ts) and kept apart from it: a reading lands every minute, and only the small rows here are
// read again with it. Scored by the week's stored table, the same for every manager.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { liveLengthSeconds, livePlayerStats, liveTeamStats, type LiveReading } from "../feeds/liveWindow";
import { scoreCoachGame, scorePlayerGame, total } from "../scoring/game";
import { coachKey, pickKey } from "../squads/squad";
import { withSettings } from "../world/gameweekSettings";
import { findSeason, seasonArgs } from "../world/season";
import { codesByOeId, teamCodesOf } from "../world/teams";
import { endOf, gameweeksOf } from "./gameweek";
import { scoredLines, type PlayedGame } from "./myPoints";
import { scoringRulesOf, type ScoringRules } from "./weekPoints";

/** A pick's part in a live game: his team, his points so far and the lines that gave them. */
export type LivePick = Pick<PlayedGame, "points" | "lines" | "player"> & { key: string; team: string };

/** A game being read: nothing before its first reading. */
export interface LiveGame {
  /** The feed's game id; a sim replay's is its Oracle's Elixir id. */
  id: string;
  state: Doc<"liveFrames">["state"];
  reading: null | { startedAt: number; lengthSeconds: number; finished: boolean; teams: string[]; picks: LivePick[] };
}

const weekArgs = { ...seasonArgs, gameweek: v.number() };

/** The week's season, its competition, its settings' table, and when it starts and ends. */
async function weekOf(ctx: QueryCtx, name: string, year: number, number: number) {
  const found = await findSeason(ctx, name, year);
  if (found === null) return null;
  const gameweeks = await gameweeksOf(ctx, found.season._id);
  const row = gameweeks.find((one) => one.number === number);
  if (row === undefined) return null;
  const end = endOf(gameweeks.find((one) => one.number === number + 1) ?? null);
  return { ...found, rules: scoringRulesOf((await withSettings(ctx, found.season, row)).runsUnder.settings), from: row.deadline, end };
}

/** The gameweek's games with a feed: those over, or those still being read, a feed that went down included.
 *  Asked apart, so each minute's reading reads only the games in play again. */
export const liveGames = query({
  args: { ...weekArgs, finished: v.boolean() },
  handler: async (ctx, { competition: name, year, gameweek, finished }): Promise<LiveGame[]> => {
    const week = await weekOf(ctx, name, year, gameweek);
    if (week === null) return [];
    const inState = (state: LiveGame["state"]) =>
      ctx.db.query("liveFrames").withIndex("by_season_state", (q) => q.eq("season", week.season._id).eq("state", state).gte("since", week.from).lt("since", week.end)).collect();
    const rows = finished ? await inState("finished") : [...(await inState("polling")), ...(await inState("down"))];
    const codes = codesByOeId(name);
    return rows.map(({ esportsGameId: id, state, reading }) => ({ id, state, reading: reading === null ? null : scoredReading(reading, codes, week.rules) }));
  },
});

/** A reading scored for each pick in it: a team we don't know has none. */
function scoredReading(reading: LiveReading, codes: ReadonlyMap<string, string>, rules: ScoringRules): NonNullable<LiveGame["reading"]> {
  const known = new Set(codes.values());
  const teams = reading.teams.flatMap(({ teamId }) => {
    const players = reading.players.filter((player) => player.teamId === teamId);
    // The feed names its players `T1 Faker` and its teams by ids of its own; a replay, both as Oracle's Elixir does.
    const code = codes.get(teamId) ?? players.map(({ name }) => name.split(" ")[0]!).find((one) => known.has(one));
    return code === undefined ? [] : [{ teamId, code, players }];
  });
  const picks = teams.flatMap(({ teamId, code, players }): LivePick[] => {
    const coach = scoreCoachGame(liveTeamStats(reading, teamId), rules.coach);
    return [
      { key: coachKey(code), team: code, points: total(coach), lines: scoredLines(coach) },
      ...players.map((player) => {
        const stats = livePlayerStats(reading, player.participantId);
        const lines = scorePlayerGame(stats, rules.player);
        const handle = player.name.startsWith(`${code} `) ? player.name.slice(code.length + 1) : player.name;
        return {
          key: pickKey({ id: handle, teamId: code, role: player.role }), team: code, points: total(lines), lines: scoredLines(lines),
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

/** The gameweek's series as lolesports.com's league page lists them. The sim reads no page: its own are its
 *  season's stored games its clock hasn't reached, of which only the teams and the start are told. */
export const weekSchedule = query({
  args: weekArgs,
  handler: async (ctx, { competition: name, year, gameweek }): Promise<WeekSeries[]> => {
    const week = await weekOf(ctx, name, year, gameweek);
    if (week === null) return [];
    if (isSim()) {
      const at = await now(ctx);
      const codes = await teamCodesOf(ctx, name);
      const games = await ctx.db.query("games").withIndex("by_startedAt", (q) => q.gte("startedAt", Math.max(week.from, at + 1)).lt("startedAt", week.end)).collect();
      return games
        .filter((game) => game.gameNumber === 1 && codes.has(game.blue.team) && codes.has(game.red.team))
        .map((game) => ({ id: game.oeId, teams: [codes.get(game.blue.team)!, codes.get(game.red.team)!], startsAt: game.startedAt, over: false, games: [] }));
    }
    const rows = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", week.season._id).gte("startsAt", week.from).lt("startsAt", week.end)).collect();
    return rows.map(({ matchId, teams, startsAt, wins, bestOf, state, games }) => ({
      id: matchId, teams: teams ?? [null, null], startsAt, wins, bestOf, over: state === "stopped", games: games.map((game) => ({ id: game.esportsGameId, number: game.number })),
    }));
  },
});
