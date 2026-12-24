import { useEffect, useState } from "react";
import { MS_PER_MINUTE } from "../../../shared/time";
import { countdownOf, countdownText, type Countdown } from "../text/time";

/** A deadline as a page gets it: its time in the manager's zone (`Wed 7:45am`) and its instant. */
export interface DeadlineAt {
  local: string;
  at: string;
}

/** A page's deadline at a moment: its time and the time left, and whether the week it was for has locked. */
export interface DeadlineNow {
  passed: boolean;
  local: string;
  countdown: string;
  /** The time left as its figures draw it; none where there is no countdown. */
  left?: Countdown;
}

const msLeft = (deadline: DeadlineAt, now: number) => Date.parse(deadline.at) - now;

/**
 * The deadline a page shows at `now`: before it passes, its own; once it passes, the next gameweek's, with
 * the week locked (spec/12, Craig, 8 Dec 2026); after the season's last there is no `next`, so its time stands with
 * no countdown. A part-minute left counts as a minute, so `0h 0m` never shows.
 */
export function deadlineAt(deadline: DeadlineAt, next: DeadlineAt | null, now: number): DeadlineNow {
  const passed = msLeft(deadline, now) <= 0;
  if (passed && next === null) return { passed, local: deadline.local, countdown: "" };
  const shown = passed && next ? next : deadline;
  const minutes = Math.max(0, Math.ceil(msLeft(shown, now) / MS_PER_MINUTE));
  const left = countdownOf(minutes);
  return { passed, local: shown.local, countdown: countdownText(left), left };
}

/** The ms from `now` until what `deadlineAt` shows next changes: the countdown's next minute, or the deadline passing. Null once both have passed. */
export function untilChange(deadline: DeadlineAt, next: DeadlineAt | null, now: number): number | null {
  const shown = msLeft(deadline, now) <= 0 ? next : deadline;
  if (shown === null) return null;
  const left = msLeft(shown, now);
  return left > 0 ? left % MS_PER_MINUTE || MS_PER_MINUTE : null;
}

/**
 * A page's deadline, live: it counts down and, when it passes on an open page, turns to the next
 * gameweek's without a reload (spec/12). With no clock, as a test or a picture renders it, it stands
 * as the page's data gives it. A new clock, as when the sim's moves on, is read at once.
 */
export function useDeadline(deadline: DeadlineAt & { countdown: string; left?: Countdown }, next: DeadlineAt | null, now?: () => number): DeadlineNow {
  const [read, setRead] = useState(() => ({ clock: now, at: now?.() }));
  if (read.clock !== now) setRead({ clock: now, at: now?.() });
  const { at } = read;
  useEffect(() => {
    if (!now || at === undefined) return;
    const wait = untilChange(deadline, next, at);
    if (wait === null) return;
    const timer = setTimeout(() => setRead({ clock: now, at: now() }), wait);
    return () => clearTimeout(timer);
    // The instants alone: a page's data may come as new objects each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, at, deadline.at, next?.at]);
  return at === undefined ? { passed: false, local: deadline.local, countdown: deadline.countdown, left: deadline.left } : deadlineAt(deadline, next, at);
}
