// A week in the address, as Points and Price changes hold it (`/points/2`, `/price-changes/3`), and the rows that open a week in a table.

import type { Go } from "../../paths";

/** The competition's first week: no ‹ before it. */
const FIRST_WEEK = 1;

/** A week's ‹ and ›, by the router: `to` gives a week's path; none before `first` (Week 1) or past the latest. */
export function weekSteps(week: number, latest: number, to: (week: number) => Go, first = FIRST_WEEK): { prev?: Go; next?: Go } {
  return {
    prev: week > first ? to(week - 1) : undefined,
    next: week < latest ? to(week + 1) : undefined,
  };
}

/** The week a path names: none the latest, `2` Week 2; undefined for a week `weeks` doesn't hold. */
export function weekInPath(param: string | undefined, weeks: ReadonlyMap<number, unknown>, latest: number): number | undefined {
  if (param === undefined) return latest;
  const week = /^\d+$/.test(param) ? Number(param) : NaN;
  return weeks.has(week) ? week : undefined;
}

/** The ids of the rows that open a week: each week's number and once-a-week figures show only there. */
export function weekStarts(rows: { id: string; week: number }[]): Set<string> {
  return new Set(rows.filter((r, i) => i === 0 || rows[i - 1]?.week !== r.week).map((r) => r.id));
}
