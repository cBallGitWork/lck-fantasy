// Settled stats on a schedule (spec/11, Final; Craig, 2 Dec 2026, #618): which seasons are due a fetch
// of Oracle's Elixir's file and Leaguepedia's pages, which of the file's games to load and which are
// stored, and the admin alerts a fetch raises. The fetching itself is convex/outbound/settledStats.ts's.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, internalQuery } from "../_generated/server";
import { alertHome, raiseAlert, raiseAlertOnce, type AlertHome } from "../admin/alerts";
import { now } from "../admin/clock";
import { literals } from "../helpers";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { requireSeason, seasonArgs } from "../world/season";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { nextMidnight, zoneDate } from "../../shared/zone";
import { rawRow } from "../schema";
import { gameByOeId, keptGames, storedOeGame } from "./load";
import { markedComplete, type OeRow } from "./oraclesElixir";

/** The cron runs hourly, so a season counts as due this much before its hours are up: a run a few
 *  seconds early still fetches. */
const CRON_SLACK_MS = 10 * MS_PER_MINUTE;

/** An admin sets the season's Oracle's Elixir file by its Google Drive id, once the file appears. */
export const setOeFile = internalMutation({
  args: { ...seasonArgs, driveId: v.string() },
  handler: async (ctx, { competition, year, driveId }) => {
    const { season } = await requireSeason(ctx, competition, year);
    if (driveId.trim() === "") throw new Error("A Drive id is needed.");
    await ctx.db.patch(season._id, { oeFileId: driveId.trim() });
  },
});

/** A season in play: its first deadline has passed and a gameweek isn't final yet. */
function inPlay(gameweeks: readonly Doc<"gameweeks">[], at: number): boolean {
  return gameweeks.some((gw) => deadlinePassed(gw.deadline, at)) && gameweeks.some((gw) => gw.state !== "final");
}

/** A season a fetch runs for: the file's league is its competition's name, such as "LCK". */
export interface DueSeason {
  season: Doc<"seasons">["_id"];
  label: string;
  league: string;
  year: number;
  /** Its competition's region and zone, for its alerts. */
  home: AlertHome;
  oeFileId: string | null;
}

/** The seasons in play whose `settled.fetchEveryHours` are up since their last fetch, each marked
 *  fetched now, so two runs never fetch one season twice. */
export const claimDueSeasons = internalMutation({
  args: {},
  handler: async (ctx): Promise<DueSeason[]> => {
    const at = await now(ctx);
    const due: DueSeason[] = [];
    for (const season of await ctx.db.query("seasons").collect()) {
      const every = season.settings.settled.fetchEveryHours * MS_PER_HOUR;
      if (season.settledFetchedAt !== undefined && at - season.settledFetchedAt < every - CRON_SLACK_MS) continue;
      if (!inPlay(await gameweeksOf(ctx, season._id), at)) continue;
      const competition = await ctx.db.get(season.competition);
      if (competition === null) throw new Error(`Season ${season.year}'s competition is gone.`);
      await ctx.db.patch(season._id, { settledFetchedAt: at });
      due.push({ season: season._id, label: `${competition.name} ${season.year}`, league: competition.name, year: season.year, home: { region: competition.region, timeZone: competition.timeZone }, oeFileId: season.oeFileId ?? null });
    }
    return due;
  },
});

/** Which of the file's games to load: a new one, one stored partial, and one whose rows the file has
 *  corrected while its week is open (spec/11, Final). One in a final week whose date the file has moved
 *  goes to the load too, which keeps it and tells an admin, as does a new one dated in a final week. A complete game the file now marks
 *  partial stays as it is. */
export const gamesToLoad = internalQuery({
  args: { league: v.string(), games: v.array(v.object({ gameId: v.string(), rows: v.array(rawRow) })) },
  handler: async (ctx, { league, games }): Promise<string[]> => {
    const isKept = await keptGames(ctx, league);
    const toLoad: string[] = [];
    for (const { gameId, rows } of games) {
      const game = await gameByOeId(ctx, gameId);
      if (game === null || !game.complete) toLoad.push(gameId);
      else if (markedComplete(rows) && !(isKept(game) && rows[0]!.date === game.blue.raw.date)) {
        const { oe } = await storedOeGame(ctx, game);
        const storedRows = [...oe.players, ...oe.teams].map((line) => line.raw);
        if (!sameRows(storedRows, rows)) toLoad.push(gameId);
      }
    }
    return toLoad;
  },
});

/** Whether two copies of a game's rows hold the same values, whatever order the rows and columns are in. */
function sameRows(a: readonly OeRow[], b: readonly OeRow[]): boolean {
  const asText = (rows: readonly OeRow[]) => JSON.stringify(rows.map((row) => JSON.stringify(Object.entries(row).sort())).sort());
  return asText(a) === asText(b);
}

/** Each of the file's games that is stored: whether its Leaguepedia page is in, and when it started. */
export const storedGames = internalQuery({
  args: { gameIds: v.array(v.string()) },
  handler: async (ctx, { gameIds }) => {
    const stored: Record<string, { hasPage: boolean; startedAt: number }> = {};
    for (const id of gameIds) {
      const game = await gameByOeId(ctx, id);
      if (game !== null) {
        stored[id] = { hasPage: game.matchDataKey !== undefined, startedAt: game.startedAt };
      }
    }
    return stored;
  },
});

/** One alert, once ever, for each of a season's games that no series holds, so it scores for nobody
 *  (spec/11, Live). Run by the live fetch and the sim's load alike (#768), once every game is in, so a
 *  game 2 that came before its game 1 isn't named. */
export const alertUnplacedGames = internalMutation({
  args: seasonArgs,
  handler: async (ctx, { competition: name, year }) => {
    const { competition, season } = await requireSeason(ctx, name, year);
    for await (const { oeId, blue } of ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", undefined))) {
      if (blue.raw.league !== name || blue.raw.year !== String(year)) continue;
      const message = `${name} ${year}: game ${oeId} couldn't be placed in a series, so it scores for nobody: a remade game, or one whose earlier games are missing.`;
      await raiseAlertOnce(ctx, { kind: "unplacedGame", message, names: [oeId], season: season._id }, competition, "ever");
    }
  },
});

/** The fetch kinds an alert is raised for: a failure each run; a missing Leaguepedia page once a day
 *  per game (spec/11, Live). */
const FETCH_ALERT_KINDS = ["fetchFailed", "noMatchData"] as const;
export type FetchAlertKind = (typeof FETCH_ALERT_KINDS)[number];

/** A fetch's alert, as often as its kind is raised (`FETCH_ALERT_KINDS`). */
export const alertFetch = internalMutation({
  args: { home: alertHome, season: v.id("seasons"), kind: literals(FETCH_ALERT_KINDS), message: v.string(), names: v.array(v.string()) },
  handler: async (ctx, { home, ...alert }) => {
    if (alert.kind === "noMatchData") await raiseAlertOnce(ctx, alert, home, "matchDay");
    else await raiseAlert(ctx, alert, home);
  },
});

/** A match day is one on which the live feed watched one of the season's games (Craig, 2 Dec 2026). Once
 *  the day after it has ended, if the file holds no game started on it, one alert names the day. */
export const checkMatchDays = internalMutation({
  args: { season: v.id("seasons"), label: v.string(), home: alertHome, gameStarts: v.array(v.number()) },
  handler: async (ctx, { season, label, home, gameStarts }) => {
    const at = await now(ctx);
    const zone = home.timeZone;
    const played = new Set(gameStarts.map((start) => zoneDate(start, zone)));
    const watched = await ctx.db.query("liveFrames").withIndex("by_season", (q) => q.eq("season", season)).collect();
    const days = new Map(watched.map((frame) => [zoneDate(frame.since, zone), frame.since]));
    for (const [day, instant] of days) {
      if (played.has(day) || at < nextMidnight(nextMidnight(instant, zone), zone)) continue;
      const date = new Date(day).toISOString().slice(0, 10);
      const message = `${label}: no game came in for ${date}, a match day the live feed watched. Its series stay provisional.`;
      await raiseAlertOnce(ctx, { kind: "noNewGames", message, names: [label, date], season }, home, "ever");
    }
  },
});
