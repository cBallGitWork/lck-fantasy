// The made-up Split 1's streams lists, one per region, as an admin keeps them (convex/world/streams.ts):
// Home's and Live's pickers both show this one list, in its order. While a series is live every stream
// counts as live, and none is otherwise (Craig, 27 Dec 2026).

import type { StoredStream } from "../../convex/world/streams";
import { REGION_KEY } from "../../shared/region";
import { DOT } from "../parts";
import { languageOf } from "../screens/live/words";

/** One stream in the picker, live while a series of its region is. Twitch and YouTube only in the beta. */
export type Stream = StoredStream & { live: boolean };

/** A made-up YouTube channel id, the shape YouTube embeds a channel's live stream by. */
const youTube = (n: number) => `UC${String(n).padStart(22, "0")}`;

/** Split 1's streams in each region. The first is the official English stream the pickers open on; the LEC's site never offers the LCK's. */
const BY_REGION: Record<typeof REGION_KEY, StoredStream[]> = {
  lck: [
    { id: "lck-en-twitch", name: "LCK", language: "English", lang: "en", platform: "Twitch", channel: "lck", official: true },
    { id: "lck-en-youtube", name: "LCK", language: "English", lang: "en", platform: "YouTube", channel: youTube(1), official: true },
    { id: "lck-ko-youtube", name: "LCK", language: "한국어", lang: "ko", platform: "YouTube", channel: youTube(2), official: true },
    { id: "caedrel", name: "Caedrel", language: "English", lang: "en", platform: "Twitch", channel: "caedrel", official: false },
    { id: "lck-vi-youtube", name: "LCK", language: "Tiếng Việt", lang: "vi", platform: "YouTube", channel: youTube(3), official: true },
    { id: "kameto", name: "Kameto", language: "Français", lang: "fr", platform: "Twitch", channel: "kamet0", official: false },
  ],
  lec: [
    { id: "lec-en-twitch", name: "LEC", language: "English", lang: "en", platform: "Twitch", channel: "lec", official: true },
    { id: "lec-en-youtube", name: "LEC", language: "English", lang: "en", platform: "YouTube", channel: youTube(4), official: true },
    { id: "caedrel", name: "Caedrel", language: "English", lang: "en", platform: "Twitch", channel: "caedrel", official: false },
    { id: "jankos", name: "Jankos", language: "English", lang: "en", platform: "Twitch", channel: "jankos", official: false },
  ],
};

/** A stored list as the pickers show it: every stream live while a series is, none otherwise. */
export const withLive = (streams: readonly StoredStream[], live: boolean): Stream[] => streams.map((s) => ({ ...s, live }));

/** The region's streams while a series is live. */
export const STREAMS = withLive(BY_REGION[REGION_KEY], true);

/** The stream a picker opens on: the official English one, else the list's first; none with an empty list. */
export const defaultStream = (streams: readonly StoredStream[]): string => (streams.find((s) => s.official && s.lang === "en") ?? streams[0])?.id ?? "";

export const DEFAULT_STREAM = defaultStream(STREAMS);

/** A stream as a picker names it, its language in English from its code: `LCK · Korean`. */
export const streamLabel = (s: StoredStream) => `${s.name}${DOT}${languageOf(s.lang)}`;

/** Where a stream's channel lives, as More's list names it: `twitch.tv/lck`. */
export const channelOf = ({ platform, channel }: StoredStream) => (platform === "Twitch" ? `twitch.tv/${channel}` : `youtube.com/channel/${channel}`);
