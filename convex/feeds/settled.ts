// Settled stats on a schedule (spec/11, Final; Craig, 2 Dec 2026, #618): which seasons are due a fetch
// of Oracle's Elixir's file and Leaguepedia's pages, which of the file's games are stored, and the
// admin alerts a fetch raises. The fetching itself is convex/outbound/settledStats.ts's.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, internalQuery } from "../_generated/server";
import { raiseAlert, raiseAlertOnce } from "../admin/alerts";
import { now } from "../admin/clock";
import { literals } from "../helpers";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { requireSeason, seasonArgs } from "../world/season";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { nextMidnight, zoneDate } from "../../shared/zone";
import { gameByOeId } from "./load";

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
  zone: string;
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
      due.push({ season: season._id, label: `${competition.name} ${season.year}`, league: competition.name, zone: competition.timeZone, oeFileId: season.oeFileId ?? null });
    }
    return due;
  },
});

/** Each of the file's games that is stored: whether Oracle's Elixir marked it complete, whether its
 *  Leaguepedia page is in, and when it started. */
export const storedGames = internalQuery({
  args: { gameIds: v.array(v.string()) },
  handler: async (ctx, { gameIds }) => {
    const stored: Record<string, { complete: boolean; hasPage: boolean; startedAt: number }> = {};
    for (const id of gameIds) {
      const game = await gameByOeId(ctx, id);
      if (game !== null) stored[id] = { complete: game.complete, hasPage: game.matchDataKey !== undefined, startedAt: game.startedAt };
    }
    return stored;
  },
});

/** A fetch's alert: one each run for a failure; one a day per game for a missing Leaguepedia page. */
export const alertFetch = internalMutation({
  args: { zone: v.string(), kind: literals(["fetchFailed", "noMatchData"]), message: v.string(), names: v.array(v.string()) },
  handler: async (ctx, { zone, ...alert }) => {
    if (alert.kind === "noMatchData") await raiseAlertOnce(ctx, alert, zone, "matchDay");
    else await raiseAlert(ctx, alert, zone);
  },
});

/** A match day is one on which the live feed watched one of the season's games (Craig, 2 Dec 2026). Once
 *  the day after it has ended, if the file holds no game started on it, one alert names the day. */
export const checkMatchDays = internalMutation({
  args: { season: v.id("seasons"), label: v.string(), zone: v.string(), gameStarts: v.array(v.number()) },
  handler: async (ctx, { season, label, zone, gameStarts }) => {
    const at = await now(ctx);
    const played = new Set(gameStarts.map((start) => zoneDate(start, zone)));
    const watched = await ctx.db.query("liveFrames").withIndex("by_season", (q) => q.eq("season", season)).collect();
    const days = new Map(watched.map((frame) => [zoneDate(frame.since, zone), frame.since]));
    for (const [day, instant] of days) {
      if (played.has(day) || at < nextMidnight(nextMidnight(instant, zone), zone)) continue;
      const date = new Date(day).toISOString().slice(0, 10);
      const message = `${label}: no game came in for ${date}, a match day the live feed watched. Its series stay provisional.`;
      await raiseAlertOnce(ctx, { kind: "noNewGames", message, names: [label, date] }, zone, "ever");
    }
  },
});
