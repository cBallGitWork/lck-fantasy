// A competition's streams (spec/12, Live): admin data, the region's official broadcasts in each language and
// the co-streamers Craig approves, each played on Twitch or YouTube. Flol asks neither whether a stream is on:
// while a series of the region is live every stream counts as live, and with none live none is (Craig,
// 27 Dec 2026), which the page knows from the series it shows.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { refuse } from "../refusal";
import { requireAdmin } from "../admin/access";
import { newStream, type NewStream, type StreamPlatform } from "./streamTables";

export { STREAM_PLATFORMS, type NewStream, type StreamPlatform } from "./streamTables";

/**
 * What each platform's embed takes as the channel: a Twitch login (`lck`), or a YouTube channel's id
 * (`UC` and 22 more), as YouTube embeds a channel's live stream by its id alone, never its @handle.
 */
const CHANNEL_SHAPES: Record<StreamPlatform, RegExp> = {
  Twitch: /^[a-zA-Z0-9_]{3,25}$/,
  YouTube: /^UC[a-zA-Z0-9_-]{22}$/,
};

/** A stream as the pickers read it. */
export type StoredStream = NewStream & { id: string };

/** Why a stream was refused. */
export type StreamRefusal = { rule: "noName" | "noLanguage" } | { rule: "badChannel"; platform: StreamPlatform };

/** A stream's fields trimmed, refused with the first rule it breaks. */
function checked(stream: NewStream): NewStream {
  const trimmed = { ...stream, name: stream.name.trim(), language: stream.language.trim(), lang: stream.lang.trim(), channel: stream.channel.trim() };
  if (trimmed.name === "") throw refuse<StreamRefusal>({ rule: "noName" });
  if (trimmed.language === "" || trimmed.lang === "") throw refuse<StreamRefusal>({ rule: "noLanguage" });
  if (!CHANNEL_SHAPES[trimmed.platform].test(trimmed.channel)) throw refuse<StreamRefusal>({ rule: "badChannel", platform: trimmed.platform });
  return trimmed;
}

const shown = ({ _id, name, language, lang, platform, channel, official }: Doc<"streams">): StoredStream => ({ id: _id, name, language, lang, platform, channel, official });

/** A competition's streams in their order: the LEC's site never offers the LCK's (Craig, 27 Dec 2026). */
export const streamList = query({
  args: { competition: v.string() },
  handler: async (ctx, { competition }): Promise<StoredStream[]> => {
    const rows = await ctx.db
      .query("streams")
      .withIndex("by_competition", (q) => q.eq("competition", competition))
      .collect();
    return rows.map(shown);
  },
});

/** An admin adds a stream at the end of the competition's list. */
export const addStream = mutation({
  args: { competition: v.string(), stream: newStream },
  handler: async (ctx, { competition, stream }): Promise<string> => {
    await requireAdmin(ctx);
    const last = await ctx.db
      .query("streams")
      .withIndex("by_competition", (q) => q.eq("competition", competition))
      .order("desc")
      .first();
    return await ctx.db.insert("streams", { competition, order: (last?.order ?? 0) + 1, ...checked(stream) });
  },
});

/** An admin changes a stream's fields; its place in the list stays. */
export const editStream = mutation({
  args: { id: v.id("streams"), stream: newStream },
  handler: async (ctx, { id, stream }): Promise<void> => {
    await requireAdmin(ctx);
    await storedStream(ctx.db.get(id), id);
    await ctx.db.patch(id, checked(stream));
  },
});

/** An admin takes a stream off the list. */
export const removeStream = mutation({
  args: { id: v.id("streams") },
  handler: async (ctx, { id }): Promise<void> => {
    await requireAdmin(ctx);
    await storedStream(ctx.db.get(id), id);
    await ctx.db.delete(id);
  },
});

async function storedStream(row: Promise<Doc<"streams"> | null>, id: Id<"streams">): Promise<Doc<"streams">> {
  const stream = await row;
  if (stream === null) throw new Error(`No stream ${id} is stored.`);
  return stream;
}
