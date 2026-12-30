// Cheers, jeers and their lines, held apart from schema.ts (spec/14, Cheers and jeers; Lines).
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { literals } from "../helpers";
import { CHEER_KINDS, TRIGGERS } from "./lines";

export const cheerKind = literals(CHEER_KINDS);

/** A preset line as lines.ts has it, `line` its id. Every region shares them. */
export const cheerLines = defineTable({ line: v.string(), kind: cheerKind, text: v.string(), trigger: literals(TRIGGERS), weight: v.number(), approved: v.boolean() }).index("by_line", ["line"]);

/** A cheer or jeer from one manager to another, parked for a gameweek of one region's season; `text` is the line as
 *  filled in when sent, but for `{team}` and `{league}`, filled in when read (`fillNames`): the receiver's team and
 *  `league` as they are named now, so a name an admin resets is gone from them too (#1228). A league deleted leaves its
 *  last name in `leagueName`, so the cheer still shows (#1334). */
export const cheers = defineTable({
  season: v.id("seasons"),
  gameweek: v.number(),
  from: v.id("managers"),
  to: v.id("managers"),
  kind: cheerKind,
  line: v.string(),
  text: v.string(),
  league: v.optional(v.id("leagues")),
  leagueName: v.optional(v.string()),
})
  .index("by_season", ["season"])
  .index("by_from", ["from", "season", "gameweek"])
  .index("by_to", ["to", "season", "gameweek"])
  .index("by_league", ["league"]);
