// Each region's deadlines, which the top bar's switcher counts down to on every page (approved/transfers/, What binds 27).
// The app fills it where the site opens more than one region; without it the switcher shows the regions' names alone.
import { createContext, useContext, useEffect, useState } from "react";
import type { RegionKey } from "../../../shared/region";
import { MS_PER_MINUTE } from "../../../shared/time";
import { countdownFigures, countdownOf } from "../text/time";

export interface RegionDeadlines {
  /** Each region's deadlines in ms, soonest first; a region not read yet, or that couldn't be, is left out. */
  of: Partial<Record<RegionKey, readonly number[]>>;
  /** The moment they are counted from: the sim's, or the real time. */
  now: () => number;
}

const RegionDeadlinesContext = createContext<RegionDeadlines>({ of: {}, now: Date.now });

export const RegionDeadlinesProvider = RegionDeadlinesContext.Provider;

/** A region's time left, and whether it is in its last day. */
export interface TimeLeft {
  text: string;
  soon: boolean;
}

/** The two biggest parts of the time to the next deadline, `3d 19h` or `5h 20m`; nothing once the last has passed. A part-minute counts as one. */
export function timeLeft(deadlines: readonly number[], now: number): TimeLeft | undefined {
  const next = deadlines.find((deadline) => deadline > now);
  if (next === undefined) return undefined;
  const left = countdownOf(Math.ceil((next - now) / MS_PER_MINUTE));
  return { text: countdownFigures(left).slice(0, 2).map(({ n, unit }) => `${n}${unit}`).join(" "), soon: left.days === 0 };
}

/** Every region's time left, kept up each minute. */
export function useTimesLeft(): (region: RegionKey) => TimeLeft | undefined {
  const { of, now } = useContext(RegionDeadlinesContext);
  const [, tick] = useState(0);
  const counts = Object.values(of).some((deadlines) => deadlines.length > 0);
  useEffect(() => {
    if (!counts) return;
    const timer = setInterval(() => tick((n) => n + 1), MS_PER_MINUTE);
    return () => clearInterval(timer);
  }, [counts]);
  return (region) => timeLeft(of[region] ?? [], now());
}
