import { channelOf, streamLabel, type Stream } from "../../fixtures/streams";

/** Twitch's player plays only on the sites it is told it is on: this one's host. */
const host = () => (typeof window === "undefined" ? "localhost" : window.location.hostname);

/** The platform's own player for a stream's channel: muted on Home, with sound on Live (spec/12, Live). */
export function embedOf({ platform, channel }: Stream, muted: boolean): string {
  if (platform === "Twitch") return `https://player.twitch.tv/?${new URLSearchParams({ channel, parent: host(), autoplay: "true", muted: String(muted) })}`;
  return `https://www.youtube.com/embed/live_stream?${new URLSearchParams({ channel, autoplay: "1", mute: muted ? "1" : "0" })}`;
}

/**
 * The picked stream, played by Twitch's or YouTube's own player. Flol never asks either whether it is on: a
 * co-streamer who is off shows the platform's own offline screen (Craig, 27 Dec 2026).
 */
export function StreamEmbed({ stream, muted, className }: { stream: Stream; muted: boolean; className: string }) {
  return (
    <iframe
      key={stream.id}
      className={className}
      src={embedOf(stream, muted)}
      title={`${streamLabel(stream)}, ${channelOf(stream)}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
    />
  );
}
