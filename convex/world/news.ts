// A player's or a coach's news (spec/12, News): a short line and the Not starting flag, which an admin writes by hand
// for his region, as FPL's staff do. The flag is set against one of his team's series and ends by itself once that
// series is played; the line stays until an admin changes or clears it (Craig, 28 Dec 2026).
import { v } from "convex/values";
import { isSame, sameSeriesWindow } from "../../shared/sameSeries";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { requireAdmin } from "../admin/access";
import { replayingSeries } from "../feeds/live";
import { refuse } from "../refusal";
import { pickArg, pickKey } from "../squads/squad";
import { competitionByName, findSeason, seasonArgs } from "./season";
import { codesByOeId, teamCodesOf } from "./teams";
import { newNews, type NewNews, type NewsFlag } from "./newsTables";

export type { NewNews, NewsFlag } from "./newsTables";

/** A pick's news as the pages read it, by his key; `flag` only while its series is still to be played. */
export type StoredNews = NewNews & { key: string };

/** Why news was refused. */
export type NewsRefusal = { rule: "noLine" | "notInRegion" | "notHisSeries" | "noSuchSeries" };

/** The news trimmed, refused with the first rule it breaks. */
function checked(competition: string, { pick, line, flag }: NewNews): NewNews {
  const trimmed = line.trim();
  if (trimmed === "") throw refuse<NewsRefusal>({ rule: "noLine" });
  if (![...codesByOeId(competition).values()].includes(pick.teamId)) throw refuse<NewsRefusal>({ rule: "notInRegion" });
  if (flag && (flag.teams.length !== 2 || !flag.teams.includes(pick.teamId))) throw refuse<NewsRefusal>({ rule: "notHisSeries" });
  return { pick, line: trimmed, ...(flag && { flag }) };
}

/** The flag's series as stored, and as listed for any of `seasons`. */
async function flaggedSeries(ctx: QueryCtx, flag: NewsFlag, seasons: readonly Id<"seasons">[], codes: ReadonlyMap<Id<"teams">, string>) {
  const { from, to } = sameSeriesWindow(flag.startsAt);
  const flagged = { teams: flag.teams, startedAt: flag.startsAt };
  const near = await ctx.db.query("series").withIndex("by_startedAt", (q) => q.gte("startedAt", from).lte("startedAt", to)).collect();
  const stored = near.filter((row) => isSame({ teams: row.teams.map((team) => codes.get(team) ?? null), startedAt: row.startedAt! }, flagged));
  const read = await Promise.all(
    seasons.map((season) => ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", from).lte("startsAt", to)).collect()),
  );
  const listed = read.flat().filter(({ teams, startsAt }) => teams !== undefined && isSame({ teams, startedAt: startsAt }, flagged));
  return { stored, listed };
}

/** Whether a flag's series has been played: stored and over, a sim replay of it done, or over on the league page. */
async function played(ctx: QueryCtx, flag: NewsFlag, season: Id<"seasons"> | undefined, codes: ReadonlyMap<Id<"teams">, string>, held: ReadonlySet<Id<"series"> | undefined>, at: number): Promise<boolean> {
  const { stored, listed } = await flaggedSeries(ctx, flag, season === undefined ? [] : [season], codes);
  return stored.some((row) => row.endedAt <= at && !held.has(row._id)) || listed.some(({ state }) => state === "stopped");
}

/** Refuses a flag that is no series stored or listed for the competition: Home and Pick Team would never show it,
 *  and it would never end. */
async function checkScheduled(ctx: QueryCtx, competition: string, flag: NewsFlag): Promise<void> {
  const found = await competitionByName(ctx, competition);
  const seasons = found === null ? [] : await ctx.db.query("seasons").withIndex("by_competition", (q) => q.eq("competition", found._id)).collect();
  const { stored, listed } = await flaggedSeries(ctx, flag, seasons.map(({ _id }) => _id), await teamCodesOf(ctx, competition));
  if (stored.length === 0 && listed.length === 0) throw refuse<NewsRefusal>({ rule: "noSuchSeries" });
}

/** A competition's news, each flag dropped once its series is played. Open to all, as the cards are. */
export const newsList = query({
  args: seasonArgs,
  handler: async (ctx, { competition, year }): Promise<StoredNews[]> => {
    const rows = await ctx.db
      .query("news")
      .withIndex("by_competition_key", (q) => q.eq("competition", competition))
      .collect();
    if (!rows.some((row) => row.flag)) return rows.map(({ key, pick, line }) => ({ key, pick, line }));
    const season = (await findSeason(ctx, competition, year))?.season._id;
    const codes = await teamCodesOf(ctx, competition);
    const held = await replayingSeries(ctx);
    const at = await now(ctx);
    return Promise.all(
      rows.map(async ({ key, pick, line, flag }) => ({ key, pick, line, ...(flag && !(await played(ctx, flag, season, codes, held, at)) && { flag }) })),
    );
  },
});

/** A flag moves with its series: each kept against one that has `moved` takes its new start, so it still shows and still ends. */
export async function followMovedFlags(ctx: MutationCtx, competition: string, moved: readonly { teams: readonly (string | null)[]; from: number; to: number }[]): Promise<void> {
  if (moved.length === 0) return;
  const rows = await ctx.db
    .query("news")
    .withIndex("by_competition_key", (q) => q.eq("competition", competition))
    .collect();
  for (const { _id, flag } of rows) {
    const move = flag && moved.find(({ teams, from }) => isSame({ teams, startedAt: from }, { teams: flag.teams, startedAt: flag.startsAt }));
    if (move) await ctx.db.patch(_id, { flag: { ...flag, startsAt: move.to } });
  }
}

/** An admin writes a pick's news, or changes it: the new line and flag take the old ones' place. */
export const setNews = mutation({
  args: { competition: v.string(), news: newNews },
  handler: async (ctx, { competition, news }): Promise<void> => {
    await requireAdmin(ctx);
    const fields = checked(competition, news);
    if (fields.flag) await checkScheduled(ctx, competition, fields.flag);
    const key = pickKey(fields.pick);
    const stored = await storedNews(ctx, competition, key);
    if (stored === null) await ctx.db.insert("news", { competition, key, ...fields });
    else await ctx.db.replace(stored._id, { competition, key, ...fields });
  },
});

/** An admin clears a pick's news, its line and flag both. */
export const clearNews = mutation({
  args: { competition: v.string(), pick: pickArg },
  handler: async (ctx, { competition, pick }): Promise<void> => {
    await requireAdmin(ctx);
    const stored = await storedNews(ctx, competition, pickKey(pick));
    if (stored === null) throw new Error(`No news of ${pickKey(pick)} is stored for the ${competition}.`);
    await ctx.db.delete(stored._id);
  },
});

const storedNews = (ctx: QueryCtx, competition: string, key: string) =>
  ctx.db
    .query("news")
    .withIndex("by_competition_key", (q) => q.eq("competition", competition).eq("key", key))
    .unique();
