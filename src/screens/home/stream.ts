import { rememberedView, rememberView, VIEW_KEYS } from "../../parts";
import { DEFAULT_STREAM, type Stream } from "../../fixtures/streams";

/**
 * The stream that plays as a series starts (spec/12, Live): the manager's remembered pick while it
 * is live, else the official English stream. The pick itself is kept for next time.
 */
export function streamToPlay(streams: readonly Stream[], remembered: string, fallback = DEFAULT_STREAM): string {
  return streams.some((s) => s.id === remembered && s.live) ? remembered : fallback;
}

/** The manager's last pick, which Home and Live share; the official English stream until one is
 *  made. Kept in this browser until the backend keeps it per manager (spec/12, Live). */
export const keptStream = (streams: readonly Stream[], storage?: Parameters<typeof rememberedView>[2]) =>
  rememberedView(VIEW_KEYS.stream, [DEFAULT_STREAM, ...streams.map((s) => s.id)], storage);

/** Keeps a pick for next time, on Home and Live alike. */
export const keepStream = (id: string, storage?: Parameters<typeof rememberView>[2]) => rememberView(VIEW_KEYS.stream, id, storage);
