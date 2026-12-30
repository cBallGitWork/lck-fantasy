// The live tables (spec/11, Live), held apart from schema.ts: each game in play's reading, and each
// series lolesports.com's league page lists, whose games are read on their own.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { literals } from "../helpers";
import { liveReading } from "./liveWindow";

/** A live game's feed: read once a minute while `polling`, then `finished`, or `down` when it
 *  went quiet too long, and still read until it comes back (spec/11, Live). */
const LIVE_FEED_STATES = ["polling", "finished", "down"] as const;

/** A scheduled series: `toCome` before its start, `reading` its games from then, `stopped` once it is
 *  over on the page or its season's `stopAfterHours` pass. */
const SCHEDULED_SERIES_STATES = ["toCome", "reading", "stopped"] as const;

/** One game of a scheduled series, by the live feed's game id. */
export const scheduledGame = v.object({ esportsGameId: v.string(), number: v.number() });

/** A series' two teams, each by its code, or null while the page doesn't name it: a later round's before
 *  its teams are settled. */
const seriesTeams = v.array(v.union(v.string(), v.null()));

/** A series' score as the page has it, which the live feed never names: each side's games won, in `teams`'
 *  order, and how many games it is the best of. Unset where the page leaves one out. */
const seriesScore = { wins: v.optional(v.array(v.number())), bestOf: v.optional(v.number()) };

/** One series of a league as its page lists it: `over` once won or every game is done. */
export const listedSeries = v.object({
  matchId: v.string(),
  teams: seriesTeams,
  /** Its scheduled start, in ms since the epoch. */
  startsAt: v.number(),
  ...seriesScore,
  over: v.boolean(),
  games: v.array(scheduledGame),
});

/** A game in play: the live feed's latest reading, folded from every window read so far (spec/11). */
export const liveFrames = defineTable({
  /** The feed's own game id, from lolesports.com's schedule pages or pasted in by an admin. */
  esportsGameId: v.string(),
  season: v.id("seasons"),
  state: literals(LIVE_FEED_STATES),
  /** When reading began, in ms since the epoch: the quiet spell that counts as down starts here
   *  until the first new reading. */
  since: v.number(),
  /** When the last new reading came in; null before the first. */
  readAt: v.union(v.number(), v.null()),
  /** When the next read is due, in ms since the epoch: one long overdue died on the way and is booked again
   *  (#1173). Missing on a row stored before it was kept. */
  nextReadAt: v.optional(v.number()),
  /** What went wrong on the latest read, for the alert if the feed goes down. */
  lastError: v.optional(v.string()),
  /** Null until the first window is read: no live points yet. */
  reading: v.union(liveReading, v.null()),
})
  .index("by_esportsGameId", ["esportsGameId"])
  .index("by_state", ["state"])
  .index("by_season", ["season", "since"])
  .index("by_season_state", ["season", "state", "since"]);

/** A series from lolesports.com's league page, stored before it starts so its games are read from
 *  its scheduled start (convex/feeds/schedule.ts). */
export const scheduledSeries = defineTable({
  season: v.id("seasons"),
  /** lolesports.com's id for the series. */
  matchId: v.string(),
  /** Its two teams by our codes, null for one not known yet; missing on a row stored before they were kept. */
  teams: v.optional(seriesTeams),
  /** Its scheduled start, in ms since the epoch. */
  startsAt: v.number(),
  /** The start it was first listed at, which gives its own week when it moves (#1301); missing on a row stored before it was kept. */
  listedAt: v.optional(v.number()),
  /** Its game 1's start, kept from the page's first move of it after a game was played: it counts in that week
   *  wherever the page moves it on (#1270). Missing on one never moved once played. */
  playedFrom: v.optional(v.number()),
  ...seriesScore,
  games: v.array(scheduledGame),
  state: literals(SCHEDULED_SERIES_STATES),
  /** The games this series started reading: only these stop with it, never one an admin pasted in. */
  started: v.array(v.string()),
})
  .index("by_matchId", ["matchId"])
  .index("by_season", ["season", "startsAt"])
  .index("by_playedFrom", ["season", "playedFrom"]);
