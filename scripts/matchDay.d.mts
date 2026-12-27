interface Series {
  teams: (string | null)[];
  startsAt: number;
  /** Whether it has been played, where the source says. */
  over?: boolean | undefined;
}

/** The series that make `now` a match day in `timeZone`. */
export function seriesHoldingRelease<T extends Series>(series: T[], now: number, timeZone: string): T[];
