import { useMemo } from "react";
import { useDeadline } from "../parts";

/** The clock a page counts down by: the sim's stored moment, or the real time where the server gives none. */
export const useClock = (simNow: number | null): (() => number) => useMemo(() => (simNow === null ? Date.now : () => simNow), [simNow]);

/** Draws the page again each minute until `at`; never with none. */
export function useTicks(at: number | undefined, now: () => number) {
  useDeadline({ at: new Date(at ?? 0).toISOString(), local: "", countdown: "" }, null, now);
}
