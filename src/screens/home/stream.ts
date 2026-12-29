import { REGION_KEY, type RegionKey } from "../../../shared/region";
import { rememberedView, rememberView, streamKeyOf } from "../../parts";
import { defaultStream, type Stream } from "../../fixtures/streams";

/**
 * The stream that plays as a series starts (spec/12, Live): the manager's remembered pick while it
 * is live, else the official English stream. The pick itself is kept for next time.
 */
export function streamToPlay(streams: readonly Stream[], remembered: string): string {
  return streams.some((s) => s.id === remembered && s.live) ? remembered : defaultStream(streams);
}

/** The manager's last pick in this region, which Home and Live share; the official English stream until one is
 *  made. Kept in this browser until the backend keeps it per manager (spec/12, Live). */
export const keptStream = (streams: readonly Stream[], storage?: Parameters<typeof rememberedView>[2], region: RegionKey = REGION_KEY) =>
  rememberedView(streamKeyOf(region), [defaultStream(streams), ...streams.map((s) => s.id)], storage);

/** Keeps a pick for next time in this region, on Home and Live alike. */
export const keepStream = (id: string, storage?: Parameters<typeof rememberView>[2], region: RegionKey = REGION_KEY) =>
  rememberView(streamKeyOf(region), id, storage);
