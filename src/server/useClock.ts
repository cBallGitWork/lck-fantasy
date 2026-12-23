import { useMemo } from "react";

/** The clock a page counts down by: the sim's stored moment, or the real time where the server gives none. */
export const useClock = (simNow: number | null): (() => number) => useMemo(() => (simNow === null ? Date.now : () => simNow), [simNow]);
