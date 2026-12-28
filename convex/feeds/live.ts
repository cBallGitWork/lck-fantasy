// Storing the live feed (spec/11, Live): each read's window folded into the game's `liveFrames` row,
// the next read booked at the competition's pace, and an admin alert when the feed stays quiet too
// long. A down feed's reading stays as it was, so points shown stay at the last reading; it is still
// read, and when readings come back its points carry on by themselves (Craig, 9 Dec 2026).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "../_generated/server";
import { raiseAlert, raiseAlerts } from "../admin/alerts";
import { isSim, now } from "../admin/clock";
import { requireSeason, requireSeasonById } from "../world/season";
import { errorText } from "../helpers";
import type { NewAlert } from "../admin/alertKinds";
import { codesByOeId } from "../world/teams";
import { withHandles } from "./livePlayers";
import { parseLiveWindow, readWindow } from "./liveWindow";
import { MS_PER_HOUR, MS_PER_MINUTE, MS_PER_SECOND, SECONDS_PER_MINUTE } from "../../shared/time";

/** How long after a game ends the league pages are read again: they carry who won it, which the feed
 *  never says, so the score is right before the next game starts. */
const SCORE_AFTER_MINUTES = 2;

/** Starts reading a live game's feed, by the feed's game id: an admin pastes one in. A game already
 *  being read is left as it is; one that finished or went down starts again, its reading kept. */
export const watchLiveGame = internalMutation({
  args: { competition: v.string(), year: v.number(), esportsGameId: v.string() },
  handler: async (ctx, { competition, year, esportsGameId }) => {
    const { season } = await requireSeason(ctx, competition, year);
    await startWatching(ctx, season._id, esportsGameId);
  },
});

/** A game's feed read from `afterMs` on: the sim staggers a day's replays this way. */
export async function startWatching(ctx: MutationCtx, season: Id<"seasons">, esportsGameId: string, afterMs = 0) {
  const row = await liveRow(ctx, esportsGameId);
  const at = await now(ctx);
  if (row?.state === "polling") return;
  if (row?.state === "down" && stillChecked(row, (await liveSettings(ctx, row)).live, at)) return;
  const fields = { season, state: "polling" as const, since: at, lastError: undefined };
  if (row === null) await ctx.db.insert("liveFrames", { esportsGameId, readAt: null, reading: null, ...fields });
  else await ctx.db.patch(row._id, fields);
  await ctx.scheduler.runAfter(afterMs, internal.outbound.liveFeed.readLiveGame, { esportsGameId });
}

/** Whether a down game is still read: for its season's `stopAfterHours` from when reading began, the
 *  window a scheduled game is read in, so a feed that comes back carries on by itself (Craig, 9 Dec
 *  2026). */
function stillChecked(row: Doc<"liveFrames">, live: Doc<"seasons">["settings"]["live"], at: number): boolean {
  return at < row.since + live.stopAfterHours * MS_PER_HOUR;
}

/** The last frame a game's reading holds, which its next read goes on from; null before its first. */
export const lastFrameAt = internalQuery({
  args: { esportsGameId: v.string() },
  handler: async (ctx, { esportsGameId }): Promise<number | null> => (await liveRow(ctx, esportsGameId))?.reading?.lastFrameAt ?? null,
});

/** One read of the feed: its window, or what went wrong. A new frame updates the reading, a down
 *  game's too, which then reads on as before; a game quiet for the season's `downAfterSeconds` after
 *  its first reading is down, an admin is told, and it is still read (`stillChecked`). */
export const storeLiveRead = internalMutation({
  args: { esportsGameId: v.string(), window: v.any(), error: v.optional(v.string()) },
  handler: async (ctx, { esportsGameId, window, error }) => {
    const row = await liveRow(ctx, esportsGameId);
    if (row === null || row.state === "finished") return;
    const { live, goldLeadAtMinutes, home } = await liveSettings(ctx, row);
    let reading = row.reading;
    let problem = error;
    if (problem === undefined) {
      try {
        reading = readWindow(row.reading, parseLiveWindow(window), goldLeadAtMinutes);
      } catch (e) {
        problem = errorText(e);
      }
    }
    const at = await now(ctx);
    if (reading !== null && reading.lastFrameAt > (row.reading?.lastFrameAt ?? 0)) {
      // The first reading names its players: each is matched to the handle his picks use (#1049), and an
      // admin is told of any with no lane opponent (spec/11, Live) or no match.
      if (row.reading === null) {
        const matched = await withHandles(ctx, reading, codesByOeId(home.name), row.season);
        reading = matched.reading;
        const noOpponent = reading.alerts.map((message): NewAlert => ({ kind: "noLaneOpponent", message, names: [esportsGameId], season: row.season }));
        await raiseAlerts(ctx, [...noOpponent, ...matched.alerts], home);
      }
      const state = reading.finished ? "finished" : "polling";
      await ctx.db.patch(row._id, { reading, readAt: at, state, lastError: undefined });
      if (state === "polling") await readAgain(ctx, esportsGameId, live.pollSeconds);
      else await ctx.scheduler.runAfter(SCORE_AFTER_MINUTES * MS_PER_MINUTE, internal.outbound.schedulePage.readSchedules, {});
      return;
    }
    // The sim's clock stands still while a replay plays, and its stored game won't change: one that can't
    // be read is down at once and read no more, so it holds nothing up (spec/15, The clock).
    if (isSim() && problem !== undefined) {
      await stopReplay(ctx, row, problem);
      return;
    }
    // A game with no reading yet hasn't started, so it is never down (spec/11, Live).
    if (row.readAt === null || at - Math.max(row.since, row.readAt) < live.downAfterSeconds * MS_PER_SECOND) {
      await ctx.db.patch(row._id, { lastError: problem });
      await readAgain(ctx, esportsGameId, live.pollSeconds);
      return;
    }
    // Already down: told once, and read on until its window is up.
    if (row.state === "down") {
      await ctx.db.patch(row._id, { lastError: problem });
      if (stillChecked(row, live, at)) await readAgain(ctx, esportsGameId, live.pollSeconds);
      return;
    }
    await ctx.db.patch(row._id, { state: "down", lastError: problem });
    const why = problem ?? row.lastError;
    const message =
      `Live game ${esportsGameId}: the feed is down, no new reading for ${live.downAfterSeconds / SECONDS_PER_MINUTE} minutes` +
      `${why === undefined ? "" : ` (${why})`}. Its live points stay at the last reading until it comes back or the series is final.`;
    await raiseAlert(ctx, { kind: "feedDown", message, names: [esportsGameId], season: row.season }, home);
    await readAgain(ctx, esportsGameId, live.pollSeconds);
  },
});

/** A sim's replay that can't go on: down, with an alert, so it holds nothing up (spec/15, The clock). */
export async function stopReplay(ctx: MutationCtx, row: Doc<"liveFrames">, problem: string): Promise<void> {
  const { home } = await liveSettings(ctx, row);
  const { esportsGameId, season } = row;
  await ctx.db.patch(row._id, { state: "down", lastError: problem });
  await raiseAlert(ctx, { kind: "feedDown", message: `Replay of game ${esportsGameId} stopped: ${problem}. Its points come from its settled stats.`, names: [esportsGameId], season }, home);
}

/** The games still being read. On the sim every live game is a replay; one whose feed went down has
 *  raised its alert, so it holds nothing up. */
export const beingRead = (ctx: QueryCtx) => ctx.db.query("liveFrames").withIndex("by_state", (q) => q.eq("state", "polling")).collect();

/** On the sim, the series with a game still being replayed: its clock has already passed them, so a table or a
 *  record counting one would give its result away. None on the real site, where a game being read has no stored result. */
export async function replayingSeries(ctx: QueryCtx): Promise<ReadonlySet<Id<"series"> | undefined>> {
  if (!isSim()) return new Set();
  const held = (await beingRead(ctx)).map(async ({ esportsGameId }) => {
    const game = await ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", esportsGameId)).unique();
    if (!game) console.error(`The game being replayed as ${esportsGameId} isn't stored: its series' result shows early.`);
    return game?.series;
  });
  return new Set(await Promise.all(held));
}

export function liveRow(ctx: QueryCtx, esportsGameId: string) {
  return ctx.db.query("liveFrames").withIndex("by_esportsGameId", (q) => q.eq("esportsGameId", esportsGameId)).unique();
}

/** The season's live settings and its competition, which an alert belongs to. */
async function liveSettings(ctx: QueryCtx, row: Doc<"liveFrames">) {
  const { season, competition } = await requireSeasonById(ctx, row.season, `Live game ${row.esportsGameId}`);
  return { live: season.settings.live, goldLeadAtMinutes: season.settings.scoring.player.goldLeadAt.atMinutes, home: competition };
}

function readAgain(ctx: MutationCtx, esportsGameId: string, pollSeconds: number) {
  return ctx.scheduler.runAfter(pollSeconds * MS_PER_SECOND, internal.outbound.liveFeed.readLiveGame, { esportsGameId });
}
