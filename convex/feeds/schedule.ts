// Reading starts on its own (spec/11, Live): each series lolesports.com's league page lists is stored
// before it starts, and every game of it is read from the series' scheduled start. A game that never
// starts is read until its series is over on the page, or its season's `stopAfterHours` pass, then no
// more, with no alert (Craig, 2 Dec 2026). A game already being read, or pasted in, is left as it is.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, type MutationCtx } from "../_generated/server";
import { raiseAlert } from "../admin/alerts";
import { now } from "../admin/clock";
import { requireSeason, seasonArgs } from "../world/season";
import { liveRow, startWatching } from "./live";
import { MS_PER_HOUR } from "../../shared/time";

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

const scheduledGame = v.object({ esportsGameId: v.string(), number: v.number() });

/** The league page's series, as schedulePage.ts reads them, stored for the season. A series new to it
 *  is stored only while it is still to be read, and booked to start and to stop; one the page now says
 *  is over stops. */
export const storeSchedule = internalMutation({
  args: {
    ...seasonArgs,
    series: v.array(v.object({ matchId: v.string(), startsAt: v.number(), over: v.boolean(), games: v.array(scheduledGame) })),
  },
  handler: async (ctx, args) => {
    const { season } = await requireSeason(ctx, args.competition, args.year);
    const at = await now(ctx);
    const stopAfterMs = season.settings.live.stopAfterHours * MS_PER_HOUR;
    for (const { matchId, startsAt, over, games } of args.series) {
      const row = await seriesRow(ctx, matchId);
      if (row === null) {
        if (over || at >= startsAt + stopAfterMs) continue;
        await ctx.db.insert("scheduledSeries", { season: season._id, matchId, startsAt, games, state: "toCome", started: [] });
        await book(ctx, matchId, startsAt, stopAfterMs);
        continue;
      }
      if (row.state === "stopped") continue;
      if (over) {
        await stop(ctx, row);
        continue;
      }
      // A series moved before it starts is booked again; a booking left at the old time does nothing.
      const moved = row.state === "toCome" && startsAt !== row.startsAt;
      await ctx.db.patch(row._id, { games, ...(moved ? { startsAt } : {}) });
      if (moved) await book(ctx, matchId, startsAt, stopAfterMs);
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
    const open = await ctx.db
      .query("alerts")
      .withIndex("by_closedAt", (q) => q.eq("closedAt", undefined))
      .collect();
    if (open.some((alert) => alert.kind === "feedDown" && alert.names[0] === page)) return;
    const message = `The ${competition} schedule page couldn't be read (${error}), so no new game's live feed starts on its own. Paste a game's id in to read it.`;
    await raiseAlert(ctx, { kind: "feedDown", message, names: [page] }, found.competition.timeZone);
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

/** The series is done with: a game it started that still waits for its first reading is read no more.
 *  A game with a reading ends as any does, on its last frame or when its feed goes down; one an admin
 *  pasted in is left to the admin. */
async function stop(ctx: MutationCtx, row: Doc<"scheduledSeries">) {
  await ctx.db.patch(row._id, { state: "stopped" });
  for (const esportsGameId of row.started) {
    const live = await liveRow(ctx, esportsGameId);
    if (live !== null && live.state === "polling" && live.reading === null) await ctx.db.delete(live._id);
  }
}
