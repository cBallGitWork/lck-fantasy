// A competition's streams (spec/12, Live): admin data, the region's official broadcasts in each language and
// the co-streamers Craig approves, each played on Twitch or YouTube. Flol asks neither whether a stream is on:
// while a series of the region is live every stream counts as live, and with none live none is (Craig,
// 27 Dec 2026), which the page knows from the series it shows.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { literals } from "../helpers";
import { refuse } from "../refusal";
import { requireAdmin } from "../admin/access";

/** The platforms the beta embeds; SOOP and CHZZK are later, once their embedding is checked (spec/12, Live). */
export const STREAM_PLATFORMS = ["Twitch", "YouTube"] as const;
export type StreamPlatform = (typeof STREAM_PLATFORMS)[number];

/**
 * What each platform's embed takes as the channel: a Twitch login (`lck`), or a YouTube channel's id
 * (`UC` and 22 more), as YouTube embeds a channel's live stream by its id alone, never its @handle.
 */
const CHANNEL_SHAPES: Record<StreamPlatform, RegExp> = {
  Twitch: /^[a-zA-Z0-9_]{3,25}$/,
  YouTube: /^UC[a-zA-Z0-9_-]{22}$/,
};

const streamFields = {
  /** `LCK`, or the co-streamer's name: `Caedrel`. */
  name: v.string(),
  /** The language, named in itself: `한국어`. */
  language: v.string(),
  /** Its code, so a screen reader reads the name in its own language: `ko`. */
  lang: v.string(),
  platform: literals(STREAM_PLATFORMS),
  /** The Twitch login or the YouTube channel id the embed plays. */
  channel: v.string(),
  /** One of the region's official broadcasts, not a co-streamer: the official English one is where a picker opens. */
  official: v.boolean(),
};

const newStream = v.object(streamFields);
export type NewStream = Infer<typeof newStream>;

/** A competition's streams, each with its place in the pickers. */
export const streams = defineTable({ competition: v.string(), order: v.number(), ...streamFields }).index("by_competition", ["competition", "order"]);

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
