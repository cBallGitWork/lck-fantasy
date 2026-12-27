// What Home's lineup and series list work out from the week's own data: a starter's series with their days, and
// which of your starters plays in each series (approved/home/, What binds 3 and 10).

import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import type { SeriesRow } from "../../parts";
import type { Doubt, PlayedBuff } from "./types";

/** What the Captain's points are multiplied by in a week with `buff` played: Double Captain's, else the season's (spec/04). */
export const captainBy = (buff: PlayedBuff | undefined) => (buff?.effect === "doubleCaptain" ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER);

/** A starter's series in the week, in the week's order: each with its day and the other side. */
export function seriesOf(team: string, week: readonly SeriesRow[]): { day: string; opponent: string }[] {
  return week.filter((s) => s.home === team || s.away === team).map((s) => ({ day: s.day, opponent: s.home === team ? s.away : s.home }));
}

/** A starter's news as his slot draws it: the admin's flag and its note (`Not starting`, `Wed`); none when he is clear. */
export const newsOf = (name: string, doubts: readonly Doubt[]) => {
  const doubt = doubts.find((d) => d.name === name);
  return doubt && { flag: doubt.flag, note: doubt.note };
};

/** A deadline's date and time with no day: `Wed 27 Jan 7:45am` is `27 Jan` and `7:45am` (approved/home/, What binds 1). */
export function dateAndTime(local: string): { date: string; time: string } {
  const [, ...rest] = local.split(" ");
  return { date: rest.slice(0, -1).join(" "), time: rest.at(-1) ?? "" };
}
