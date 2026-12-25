// Reading Riot's live feed (spec/11, Live): every 10-second window of a game since its last reading,
// handed as one to convex/feeds/live.ts, which stores it and books the next read. A failed read is
// handed over too, so a feed that stays down raises an admin alert rather than a silent gap.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { isSim } from "../admin/clock";
import { parseLiveWindow, type LiveWindow } from "../feeds/liveWindow";
import { errorText } from "../helpers";
import { MS_PER_SECOND } from "../../shared/time";

/** A game's window by the feed's game id: the one a `startingTime` names, or the game's first with none
 *  (docs/research/live-data-sources.md, section 3). */
const LIVE_FEED_WINDOW = "https://feed.lolesports.com/livestats/v1/window/";
/** How long a read may take before it counts as failed: the next is booked only once this one ends, so
 *  a hung feed would otherwise never be read again. */
const FEED_TIMEOUT_MS = 10 * MS_PER_SECOND;
/** The feed's own: a window is 10 seconds, starts on a multiple of them, and is refused until 20 seconds
 *  after it ends. 5 more, for a clock a little off the feed's. */
const WINDOW_MS = 10 * MS_PER_SECOND;
const WINDOW_READY_MS = 25 * MS_PER_SECOND;
/** The most windows one read asks for: 5 minutes. After a longer gap the newest are read, and the final
 *  stats settle what was missed. */
const MAX_WINDOWS = 30;

/** One window of the feed, or null when it has none for then. */
async function fetchWindow(esportsGameId: string, startingAt?: number): Promise<LiveWindow | null> {
  const from = startingAt === undefined ? "" : `?startingTime=${new Date(startingAt).toISOString()}`;
  const response = await fetch(LIVE_FEED_WINDOW + encodeURIComponent(esportsGameId) + from, { signal: AbortSignal.timeout(FEED_TIMEOUT_MS) });
  const body = await response.text();
  if (!response.ok) throw new Error(`the feed answered ${response.status}`);
  return body === "" ? null : parseLiveWindow(JSON.parse(body));
}

/** Every frame since `lastFrameAt`, or since the game began with none, as one window. A window that fails
 *  ends it there, so the next read asks for it again; it throws only when no window came at all. */
async function readSince(esportsGameId: string, lastFrameAt: number | null): Promise<LiveWindow> {
  const first = lastFrameAt === null ? await fetchWindow(esportsGameId) : null;
  const since = lastFrameAt ?? Date.parse(first?.frames.at(-1)?.rfc460Timestamp ?? "");
  const starts: number[] = [];
  const newest = Math.floor((Date.now() - WINDOW_READY_MS - WINDOW_MS) / WINDOW_MS) * WINDOW_MS;
  // With no first window the game hasn't begun: `since` is no time, and nothing more is asked for.
  for (let at = newest; at + WINDOW_MS > since && starts.length < MAX_WINDOWS; at -= WINDOW_MS) starts.unshift(at);
  const results = await Promise.allSettled(starts.map((at) => fetchWindow(esportsGameId, at)));
  const windows = first === null ? [] : [first];
  for (const result of results) {
    if (result.status === "rejected") {
      if (windows.length === 0) throw result.reason;
      console.error(`Live game ${esportsGameId}: a window failed, so it is asked for again (${errorText(result.reason)}).`);
      break;
    }
    if (result.value !== null) windows.push(result.value);
  }
  const [head] = windows;
  if (head === undefined) throw new Error("the feed sent no window");
  return { ...head, frames: windows.flatMap((window) => window.frames) };
}

export const readLiveGame = internalAction({
  args: { esportsGameId: v.string() },
  handler: async (ctx, { esportsGameId }) => {
    let window: unknown = null;
    let error: string | undefined;
    // The sim reads no feed: its replay answers as the feed would (convex/feeds/replay.ts).
    if (isSim()) {
      try {
        window = await ctx.runQuery(internal.feeds.replay.replayRead, { esportsGameId });
      } catch (e) {
        error = `the replay couldn't be read: ${errorText(e)}`;
      }
      await ctx.runMutation(internal.feeds.live.storeLiveRead, { esportsGameId, window, error });
      return;
    }
    try {
      window = await readSince(esportsGameId, await ctx.runQuery(internal.feeds.live.lastFrameAt, { esportsGameId }));
    } catch (e) {
      error = errorText(e);
    }
    await ctx.runMutation(internal.feeds.live.storeLiveRead, { esportsGameId, window, error });
  },
});
