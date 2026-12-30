// The stored games (ARCHITECTURE.md, Data), held apart from schema.ts: each game as Oracle's Elixir sent
// it, with its rows and its Leaguepedia page each in a table of its own, so reading a game stays small (#785, #1205).
import { defineTable } from "convex/server";
import { v } from "convex/values";

/** A source's row as it sent it: column name to text (ARCHITECTURE.md, Data). */
export const rawRow = v.record(v.string(), v.string());

/** One side of a game: its team's lines for the coach (spec/05, The coach). */
const teamLine = v.object({
  team: v.id("teams"),
  won: v.boolean(),
  firstTower: v.boolean(),
  drakes: v.number(),
  barons: v.number(),
  elders: v.number(),
  /** Where the side's row was kept before #1205, until convex/feeds/moveRows.ts moves it to `gameRows`. */
  raw: v.optional(rawRow),
});

/** What the stats job checks of a game's rows, as the file wrote them: its date, league and year. */
const sentFields = v.object({ date: v.string(), league: v.string(), year: v.string() });

export const games = defineTable({
  oeId: v.string(),
  /** Unset for a game out of sequence, for an admin to place. */
  series: v.optional(v.id("series")),
  /** The two teams' ids, sorted, to find a pair's games. */
  pair: v.string(),
  gameNumber: v.number(),
  startedAt: v.number(),
  patch: v.string(),
  lengthSeconds: v.number(),
  /** Oracle's Elixir's "complete": a partial game can't settle a series. */
  complete: v.boolean(),
  winner: v.id("teams"),
  blue: teamLine,
  red: teamLine,
  /** Unset on a game stored before #1205 until convex/feeds/moveRows.ts moves its rows (convex/feeds/load.ts, `sentOf`). */
  sent: v.optional(sentFields),
  /** The key of Leaguepedia's page, once its match data is in; the page itself is in `gamePages`. */
  matchDataKey: v.optional(v.string()),
  /** Oracle's Elixir's rows as stored, as a short fingerprint (convex/feeds/oraclesElixir.ts,
   *  `rowsFingerprint`), so a fetch knows an unchanged game without reading its stats; unset on a game
   *  stored before #785 until it is loaded again. */
  rowsFingerprint: v.optional(v.string()),
  /** Where the page was kept before #785, until convex/feeds/movePages.ts moves it to `gamePages`. */
  matchData: v.optional(v.any()),
})
  .index("by_oeId", ["oeId"])
  .index("by_pair", ["pair"])
  .index("by_series", ["series"])
  .index("by_startedAt", ["startedAt"]);

/** A game's Oracle's Elixir rows, its players' and its sides', as the file sent them: about 31 KB, so it is read only
 *  to load, settle or replay the game (#1205). */
export const gameRows = defineTable({ game: v.id("games"), rows: v.array(rawRow) }).index("by_game", ["game"]);

/** Each player's stats in a game (convex/stats), as the feeds sent them. */
export const gameStats = defineTable({
  game: v.id("games"),
  player: v.id("players"),
  participantId: v.number(),
  kills: v.number(),
  deaths: v.number(),
  assists: v.number(),
  goldLeadAt: v.union(v.number(), v.null()),
  firstBlood: v.boolean(),
  biggestMultikill: v.number(),
  /** Leaguepedia's, unset until its match data is in. */
  soloKills: v.optional(v.number()),
  steals: v.optional(v.number()),
  /** Where the player's row was kept before #1205, until convex/feeds/moveRows.ts moves it to `gameRows`. */
  raw: v.optional(rawRow),
})
  .index("by_game", ["game"])
  .index("by_player", ["player"]);

/** A game's Leaguepedia match data, as it sent it: about 150 KB, so it is read only to settle its series. */
export const gamePages = defineTable({ game: v.id("games"), page: v.any() }).index("by_game", ["game"]);
