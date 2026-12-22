// Reading starts on its own (spec/11, Live): each series lolesports.com's league page lists is stored
// before it starts, and every game of it is read from the series' scheduled start. A game that never
// starts is read until its series is over on the page, or its season's `stopAfterHours` pass, then no
// more, with no alert (Craig, 2 Dec 2026). A game already being read, or pasted in, is left as it is.
// A series postponed after its start waits again, and is read on its new date, but for a game that had
// already sent a reading: an admin pastes that one in again.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, type MutationCtx } from "../_generated/server";
import { hasOpenAlert, raiseAlert } from "../admin/alerts";
import { now } from "../admin/clock";
import { requireSeason, seasonArgs } from "../world/season";
import { liveRow, startWatching } from "./live";
import { scheduledGame } from "./liveTables";
import { MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";

/** How many polls ahead a new start must be before a series already started waits for it. A dropped
 *  game's last read is booked up to one poll on; by two it has found no game and ended, so the new
 *  start never leaves a game read twice over. */
const LAST_READ_POLLS = 2;

/** A league page to read: the competition's latest season and its page's slug. */
export interface ScheduleToRead {
  competition: string;
  year: number;
  leagueSlug: string;
}

/** Each competition's latest season, whose league page is read. */
export const schedulesToRead = internalQuery({
  args: {},
  handler: async (ctx): Promise<ScheduleToRead[]> => {
    const toRead: ScheduleToRead[] = [];
    for (const competition of await ctx.db.query("competitions").collect()) {
      const season = await ctx.db
        .query("seasons")
        .withIndex("by_competition", (q) => q.eq("competition", competition._id))
        .order("desc")
        .first();
      if (season !== null) toRead.push({ competition: competition.name, year: season.year, leagueSlug: season.settings.live.leagueSlug });
    }
    return toRead;
  },
});

/** The league page's series, as schedulePage.ts reads them, stored for the season. A series new to it
 *  is stored only while it is still to be read, and booked to start and to stop; one the page now says
 *  is over stops; one moved is booked again. */
export const storeSchedule = internalMutation({
  args: {
    ...seasonArgs,
    series: v.array(v.object({ matchId: v.string(), startsAt: v.number(), over: v.boolean(), games: v.array(scheduledGame) })),
  },
  handler: async (ctx, args) => {
    const { season } = await requireSeason(ctx, args.competition, args.year);
    const at = await now(ctx);
    const { stopAfterHours, pollSeconds } = season.settings.live;
    const stopAfterMs = stopAfterHours * MS_PER_HOUR;
    const lastReadsEndedAt = at + LAST_READ_POLLS * pollSeconds * MS_PER_SECOND;
    for (const { matchId, startsAt, over, games } of args.series) {
      const row = await seriesRow(ctx, matchId);
      if (row === null) {
        if (over || at >= startsAt + stopAfterMs) continue;
        await ctx.db.insert("scheduledSeries", { season: season._id, matchId, startsAt, games, state: "toCome", started: [] });
        await book(ctx, matchId, startsAt, stopAfterMs);
        continue;
      }
      // A booking left at the old time does nothing.
      const bookAgain = !over && startsAt !== row.startsAt && (row.state === "toCome" || startsAt > lastReadsEndedAt);
      if (row.state === "stopped" && !bookAgain) continue;
      if (over) {
        await stop(ctx, row);
        continue;
      }
      if (bookAgain) {
        if (row.state === "reading") await stop(ctx, row);
        await ctx.db.patch(row._id, { games, startsAt, state: "toCome", started: [] });
        await book(ctx, matchId, startsAt, stopAfterMs);
        continue;
      }
      await ctx.db.patch(row._id, { games });
      if (row.state === "reading") await watchGames(ctx, { ...row, games });
    }
  },
});

/** A series' scheduled start: its games are read from now on. */
export const startSeries = internalMutation({
  args: { matchId: v.string() },
  handler: async (ctx, { matchId }) => {
    const row = await seriesRow(ctx, matchId);
    if (row === null || row.state !== "toCome" || (await now(ctx)) < row.startsAt) return;
    await ctx.db.patch(row._id, { state: "reading" });
    await watchGames(ctx, row);
  },
});

/** A series' `stopAfterHours` since its scheduled start: its games that never started are read no more. */
export const stopSeries = internalMutation({
  args: { matchId: v.string() },
  handler: async (ctx, { matchId }) => {
    const row = await seriesRow(ctx, matchId);
    if (row === null || row.state === "stopped") return;
    const season = await ctx.db.get(row.season);
    if (season === null) throw new Error(`Scheduled series ${matchId}'s season is gone.`);
    if ((await now(ctx)) < row.startsAt + season.settings.live.stopAfterHours * MS_PER_HOUR) return;
    await stop(ctx, row);
  },
});

/** The league page couldn't be read: an admin is told, once while an alert for the page is open, so a
 *  page down for hours is one row, not one a read. */
export const scheduleUnread = internalMutation({
  args: { ...seasonArgs, page: v.string(), error: v.string() },
  handler: async (ctx, { competition, year, page, error }) => {
    const found = await requireSeason(ctx, competition, year);
    if (await hasOpenAlert(ctx, "feedDown", [page])) return;
    const message = `The ${competition} schedule page couldn't be read (${error}), so no new game's live feed starts on its own. Paste a game's id in to read it.`;
    await raiseAlert(ctx, { kind: "feedDown", message, names: [page] }, found.competition);
  },
});

function seriesRow(ctx: MutationCtx, matchId: string) {
  return ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", matchId)).unique();
}

async function book(ctx: MutationCtx, matchId: string, startsAt: number, stopAfterMs: number) {
  await ctx.scheduler.runAt(startsAt, internal.feeds.schedule.startSeries, { matchId });
  await ctx.scheduler.runAt(startsAt + stopAfterMs, internal.feeds.schedule.stopSeries, { matchId });
}

/** Each of the series' games not yet read starts being read, noted as one the series started. */
async function watchGames(ctx: MutationCtx, row: Doc<"scheduledSeries">) {
  const started = [...row.started];
  for (const { esportsGameId } of row.games) {
    if ((await liveRow(ctx, esportsGameId)) !== null) continue;
    await startWatching(ctx, row.season, esportsGameId);
    started.push(esportsGameId);
  }
  if (started.length > row.started.length) await ctx.db.patch(row._id, { started });
}

/** The series is done with, or postponed: a game it started that still waits for its first reading is read no more.
 *  A game with a reading ends as any does, on its last frame or once its feed is down past its window; one an admin
 *  pasted in is left to the admin. */
async function stop(ctx: MutationCtx, row: Doc<"scheduledSeries">) {
  await ctx.db.patch(row._id, { state: "stopped" });
  for (const esportsGameId of row.started) {
    const live = await liveRow(ctx, esportsGameId);
    if (live !== null && live.state === "polling" && live.reading === null) await ctx.db.delete(live._id);
  }
}
