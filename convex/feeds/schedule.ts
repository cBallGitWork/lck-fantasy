// Reading starts on its own (spec/11, Live): each series lolesports.com's league page lists is stored
// before it starts, and every game of it is read from the series' scheduled start. A game that never
// starts is read until its series is over on the page, or its season's `stopAfterHours` pass, then no
// more, with no alert (Craig, 2 Dec 2026). A game already being read, or pasted in, is left as it is.
// A series postponed after its start waits again, and is read on its new date, but for a game that had
// already sent a reading: an admin pastes that one in again.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, type MutationCtx } from "../_generated/server";
import { closeOpenAlerts, hasOpenAlert, raiseAlert, raiseAlertOnce } from "../admin/alerts";
import { isSim, now } from "../admin/clock";
import { gameweeksOf } from "../gameweeks/gameweek";
import { followFirstReads, followMovedSeries, type MovedSeries, type SeriesStart } from "../gameweeks/movedDeadline";
import { followMovedFlags } from "../world/news";
import { requireSeason, seasonArgs } from "../world/season";
import { codesByOeId, teamCodesOf } from "../world/teams";
import { liveRow, startWatching } from "./live";
import { listedSeries } from "./liveTables";
import { samePair, sameSeriesWindow } from "../../shared/sameSeries";
import { sum } from "../../shared/sum";
import { MS_PER_HOUR, MS_PER_SECOND } from "../../shared/time";

/** How many polls after a series stops its games may be read again. A dropped game's last read is
 *  booked up to one poll on; by two it has found no game and ended, so a new start never leaves a
 *  game read twice over. */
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
 *  is over stops; one moved is booked again (`readFrom`), or read on until its new start's hours are up,
 *  and takes its week's deadline with it where it moves the week's first series, unless a game of it is
 *  played, as it then stays in game 1's week (#1194), whose start it keeps (`playedFrom`, #1270); as does one new to it
 *  that starts before its week's first was due (movedDeadline.ts), and any Not starting flag set against it. */
export const storeSchedule = internalMutation({
  args: {
    ...seasonArgs,
    series: v.array(listedSeries),
  },
  handler: async (ctx, args) => {
    const { season, competition } = await requireSeason(ctx, args.competition, args.year);
    const at = await now(ctx);
    const known = new Set(codesByOeId(competition.name).values());
    const { stopAfterHours, pollSeconds } = season.settings.live;
    /** The page's codes as ours: one that isn't is left out, and an admin told once. */
    const ourTeams = async (codes: readonly (string | null)[]): Promise<(string | null)[]> => {
      for (const code of codes) {
        if (code === null || known.has(code)) continue;
        const message = `The ${competition.name} schedule page names a team ${code}, which isn't one of ours, so its series show no team there. Its code needs adding to the league's teams.json.`;
        await raiseAlertOnce(ctx, { kind: "unknownTeam", message, names: [code], season: season._id }, competition, "ever");
      }
      return codes.map((code) => (code !== null && known.has(code) ? code : null));
    };
    const stopAfterMs = stopAfterHours * MS_PER_HOUR;
    const lastReadsMs = LAST_READ_POLLS * pollSeconds * MS_PER_SECOND;
    const moves: (MovedSeries & { teams: (string | null)[]; played: boolean })[] = [];
    const codes = await teamCodesOf(ctx, competition.name);
    const firstReads: SeriesStart[] = [];
    for (const { matchId, startsAt, over, games, teams: listed, wins, bestOf } of args.series) {
      const row = await seriesRow(ctx, matchId);
      if (row === null) {
        if (over || at >= startsAt + stopAfterMs) continue;
        await ctx.db.insert("scheduledSeries", { season: season._id, matchId, teams: await ourTeams(listed), startsAt, listedAt: startsAt, wins, bestOf, games, state: "toCome", started: [] });
        await book(ctx, matchId, startsAt, startsAt + stopAfterMs);
        firstReads.push({ matchId, startsAt });
        continue;
      }
      if (over) {
        await ctx.db.patch(row._id, { wins, bestOf });
        if (row.state !== "stopped") await stop(ctx, row);
        continue;
      }
      const moved = startsAt !== row.startsAt;
      const from = moved ? readFrom(row, startsAt, at, stopAfterMs, lastReadsMs) : null;
      const played = moved && (row.playedFrom !== undefined || (await hasPlayed(ctx, row, wins, codes)));
      const kept = played ? { playedFrom: row.playedFrom ?? row.startsAt } : {};
      // A booking left at the old time does nothing.
      if (from !== null) {
        if (row.state === "reading") await stop(ctx, row);
        const teams = await ourTeams(listed);
        await ctx.db.patch(row._id, { teams, wins, bestOf, games, startsAt, ...kept, state: "toCome", started: [] });
        await book(ctx, matchId, from, startsAt + stopAfterMs);
        moves.push({ matchId, teams, listedAt: row.listedAt ?? row.startsAt, from: row.startsAt, to: startsAt, played });
        continue;
      }
      if (row.state === "stopped") continue;
      const teams = await ourTeams(listed);
      await ctx.db.patch(row._id, { teams, wins, bestOf, games, startsAt, ...kept });
      if (moved) {
        await bookStop(ctx, matchId, startsAt + stopAfterMs);
        moves.push({ matchId, teams, listedAt: row.listedAt ?? row.startsAt, from: row.startsAt, to: startsAt, played });
      }
      if (row.state === "reading") await watchGames(ctx, { ...row, games });
    }
    // First, so a new series is inside its week's window when the moves find each week's first.
    if (firstReads.length > 0) {
      await followFirstReads(ctx, await gameweeksOf(ctx, season._id), firstReads, season.settings.deadlineMinutesBefore, competition.timeZone, at);
    }
    // One with a game played stays in game 1's week, so its move shifts no deadline (#1194).
    await followMovedSeries(ctx, competition, season, moves.filter(({ played }) => !played), at);
    await followMovedFlags(ctx, competition.name, moves);
  },
});

/** A season's series from its schedule file, on a sim site alone: it reads no league page, so a real season on it
 *  would show no opponents (Craig, 31 Dec 2026). They take the place of those stored before, and none is booked to
 *  be read. The real site stores none, as its page's own would then stand twice. */
export const storeSimSchedule = internalMutation({
  args: { ...seasonArgs, series: v.array(v.object({ startsAt: v.number(), teams: v.array(v.string()), bestOf: v.number() })) },
  handler: async (ctx, args): Promise<{ stored: number }> => {
    if (!isSim()) return { stored: 0 };
    const { season, competition } = await requireSeason(ctx, args.competition, args.year);
    const known = new Set(codesByOeId(competition.name).values());
    for (const row of await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season._id)).collect()) await ctx.db.delete(row._id);
    for (const { startsAt, teams, bestOf } of args.series) {
      const unknown = teams.find((code) => !known.has(code));
      if (unknown !== undefined) throw new Error(`The ${competition.name}'s schedule file names a team ${unknown}, which isn't one of ours.`);
      const matchId = [competition.name, args.year, startsAt, ...teams].join("-");
      await ctx.db.insert("scheduledSeries", { season: season._id, matchId, teams, startsAt, listedAt: startsAt, bestOf, games: [], state: "toCome", started: [] });
    }
    return { stored: args.series.length };
  },
});

/** When a series moved to `startsAt` is booked to be read from, or null when it isn't booked again: one
 *  being read, moved to a time gone or nearly here, reads on; one stopped before its hours were up was
 *  over, so it stays stopped; and one whose new hours are up too has nothing left to read. One stopped
 *  by its hours is read at once if its new start has gone, after its last booked reads have ended. */
function readFrom(row: Doc<"scheduledSeries">, startsAt: number, at: number, stopAfterMs: number, lastReadsMs: number): number | null {
  if (row.state === "toCome" || startsAt > at + lastReadsMs) return startsAt;
  const hoursUpAt = row.startsAt + stopAfterMs;
  if (row.state === "reading" || at < hoursUpAt || at >= startsAt + stopAfterMs) return null;
  return Math.max(at, startsAt, hoursUpAt + lastReadsMs);
}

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
    await raiseAlert(ctx, { kind: "feedDown", message, names: [page], season: found.season._id }, found.competition);
  },
});

/** The league page was read: its open alert is closed, so the page's next outage is a new row. The
 *  day's one email (alerts.ts) still keeps a page that comes and goes from flooding the admin (#1292). */
export const scheduleRead = internalMutation({
  args: { page: v.string() },
  handler: async (ctx, { page }) => {
    await closeOpenAlerts(ctx, "feedDown", [page]);
  },
});

/** Whether a series has a game played: won on the page, before or now (`wins`), read live, or stored. */
async function hasPlayed(ctx: MutationCtx, row: Doc<"scheduledSeries">, wins: readonly number[] | undefined, codes: ReadonlyMap<Id<"teams">, string>): Promise<boolean> {
  if (sum(row.wins ?? []) > 0 || sum(wins ?? []) > 0) return true;
  for (const esportsGameId of row.started) if ((await liveRow(ctx, esportsGameId))?.reading) return true;
  const [one, other] = row.teams ?? [];
  if (!one || !other) return false;
  const { from, to } = sameSeriesWindow(row.startsAt);
  const stored = await ctx.db.query("series").withIndex("by_startedAt", (q) => q.gte("startedAt", from).lt("startedAt", to)).collect();
  return stored.some(({ teams }) => samePair(teams.map((team) => codes.get(team) ?? null), [one, other]));
}

function seriesRow(ctx: MutationCtx, matchId: string) {
  return ctx.db.query("scheduledSeries").withIndex("by_matchId", (q) => q.eq("matchId", matchId)).unique();
}

async function book(ctx: MutationCtx, matchId: string, from: number, until: number) {
  await ctx.scheduler.runAt(from, internal.feeds.schedule.startSeries, { matchId });
  await bookStop(ctx, matchId, until);
}

const bookStop = (ctx: MutationCtx, matchId: string, until: number) => ctx.scheduler.runAt(until, internal.feeds.schedule.stopSeries, { matchId });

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
