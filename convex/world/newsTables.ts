// The news table (convex/world/news.ts), held apart from schema.ts so the schema imports no function.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";
import { pickArg } from "../squads/squad";

/** The one flag there is, Not starting, set against one of his team's series (Craig, 28 Dec 2026): its two sides by
 *  code and its start. Its day is the series'. */
export const newsFlag = v.object({ teams: v.array(v.string()), startsAt: v.number() });
export type NewsFlag = Infer<typeof newsFlag>;

/** What an admin writes for a player or a coach: the short line his card shows, and the flag, when there is one. */
export const newNews = v.object({ pick: pickArg, line: v.string(), flag: v.optional(newsFlag) });
export type NewNews = Infer<typeof newNews>;

/** A competition's news, one row a pick, by its key (`pickKey`). */
export const news = defineTable({ competition: v.string(), key: v.string(), ...newNews.fields }).index("by_competition_key", ["competition", "key"]);
