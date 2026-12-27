// The streams table (convex/world/streams.ts), held apart from schema.ts so the schema imports no function.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";
import { literals } from "../helpers";

/** The platforms the beta embeds; SOOP and CHZZK are later, once their embedding is checked (spec/12, Live). */
export const STREAM_PLATFORMS = ["Twitch", "YouTube"] as const;
export type StreamPlatform = (typeof STREAM_PLATFORMS)[number];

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

export const newStream = v.object(streamFields);
export type NewStream = Infer<typeof newStream>;

/** A competition's streams, each with its place in the pickers. */
export const streams = defineTable({ competition: v.string(), order: v.number(), ...streamFields }).index("by_competition", ["competition", "order"]);
