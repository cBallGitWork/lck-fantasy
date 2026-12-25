// The deadline panel's next deadlines (spec/12, Home): the three after this week's, rolling on into
// the next split's first once its date is known (Craig, 9 Dec 2026).

/** A gameweek's deadline: its split's name from the season's data (`Split 1`), its week and when, in ms since the epoch. */
export interface Deadline {
  split: string;
  week: number;
  at: number;
}

/** How many deadlines the panel lists after this week's. */
const NEXT_DEADLINE_COUNT = 3;

/** A split's first deadlines, as Home lists them before it starts (approved/between-splits/). */
export const firstDeadlines = <D extends { at: number }>(ofSplit: readonly D[]): D[] => [...ofSplit].sort((a, b) => a.at - b.at).slice(0, NEXT_DEADLINE_COUNT);

/**
 * The deadlines after `current`, soonest first, at most `NEXT_DEADLINE_COUNT`. Near a split's end they
 * roll on into the next split's first deadline, when the calendar holds it, and stop there. Example:
 * Week 8 of a 9-week Split 1 lists Week 9, then Split 2's Week 1 once its date is known.
 */
export function nextDeadlines(calendar: readonly Deadline[], current: Deadline): Deadline[] {
  const after = [...calendar].filter((d) => d.at > current.at).sort((a, b) => a.at - b.at);
  const nextSplit = after.findIndex((d) => d.split !== current.split);
  return (nextSplit === -1 ? after : after.slice(0, nextSplit + 1)).slice(0, NEXT_DEADLINE_COUNT);
}
