// Each pick's counts for a gameweek, stored in one row (spec/12, Stats), held apart from schema.ts. A season of games
// is far more than one query may read, each with its Leaguepedia page, so Stats adds these up instead; and each
// pick's points per series beside them, for his card.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";

/** A pick's gameweek so far, its final series alone: how many managers' squads hold him, his games, series and points,
 *  and each line's count by its key, a line with none left out; and each line's points from his games that counted,
 *  a line with none left out, missing on a row stored before they were (#1021). `seriesWon` is a coach's. */
export const pickStats = v.object({
  key: v.string(),
  owners: v.number(),
  games: v.number(),
  series: v.number(),
  seriesWon: v.optional(v.number()),
  points: v.number(),
  lines: v.record(v.string(), v.number()),
  linePoints: v.optional(v.record(v.string(), v.number())),
});
export type PickStats = Infer<typeof pickStats>;

export const weekStats = defineTable({ season: v.id("seasons"), gameweek: v.number(), managers: v.number(), picks: v.array(pickStats) }).index("by_gameweek", ["season", "gameweek"]);

/** A player's or coach's one final series, by `pickKey`, so a card reads his series without a game's page (#887): when
 *  it started, the other team's code, whether he played its first game, a coach whenever his team did, the champion
 *  he played in each of his games, in order, and his points from it. A player on either team's roster who played
 *  none of it has one too, with no champion and 0. A player's also holds each game's points and result, in the
 *  champions' order, and his kills, deaths and assists over the series, for his card's Champions and History
 *  (#1021); missing on a row stored before they were. */
export const seriesPoint = v.object({
  key: v.string(),
  series: v.id("series"),
  startedAt: v.number(),
  opponent: v.string(),
  started: v.boolean(),
  champions: v.array(v.string()),
  points: v.number(),
  gamePoints: v.optional(v.array(v.number())),
  gamesWon: v.optional(v.array(v.boolean())),
  kda: v.optional(v.array(v.number())),
});
export type SeriesPoint = Infer<typeof seriesPoint>;

/** Each `seriesPoint` of a gameweek, kept with its `weekStats` row and replaced with it. */
export const seriesPoints = defineTable({ season: v.id("seasons"), gameweek: v.number(), ...seriesPoint.fields })
  .index("by_gameweek", ["season", "gameweek"])
  .index("by_pick", ["season", "key", "startedAt"]);
