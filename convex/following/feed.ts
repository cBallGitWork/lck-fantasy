// A manager's feed (spec/14-following.md, The feed): for each manager they follow, their moves at
// the deadline and how each swap is doing, and their points at the end of each series, a big Captain
// marked. Who they follow is the server's to say (weeks.ts): every week given here shows.
import type { Transfer } from "../squads/budget";
import type { BuffEffect } from "../squads/buffs";
import { sum } from "../../shared/sum";
import { isCarrying, lineupPoints, type Multipliers } from "../squads/carry";
import { pickKey, type Pick, type ScoringPick } from "../squads/squad";
import { swapGains } from "../squads/swapGains";

export interface FeedSettings {
  /** A Captain scoring this many or more in a series, after the multiplier, is a big Captain: 20 (spec/14). */
  bigCaptainPoints: number;
}

/** A finished series of the gameweek: each pick who played in it, by `pickKey`, with their series points. */
export interface FinishedSeries {
  id: string;
  finishedAt: number;
  points: ReadonlyMap<string, number>;
}

interface FeedGameweek {
  deadline: number;
  series: readonly FinishedSeries[];
}

/** One manager's gameweek: the line-up that scores, who takes the multiplier, and their moves. */
export interface ManagerWeek {
  managerId: string;
  lineup: readonly ScoringPick[];
  /** Who is multiplied, and by what (`buffLineup`). */
  multipliers: Multipliers;
  transfers: readonly Transfer[];
  buff: BuffEffect | null;
}

export interface Swap {
  out: Pick;
  in: Pick;
  /** What it has gained over the series finished so far (`swapGains`). */
  soFar: number;
}

/** One of the line-up who played in a series: his points in it, and before his multiplier where he has one. */
export interface SeriesPick {
  pick: Pick;
  points: number;
  multiplied?: { before: number; by: number };
}

export type FeedItem =
  | { kind: "moves"; managerId: string; at: number; buff: BuffEffect | null; swaps: Swap[] }
  | { kind: "seriesPoints"; managerId: string; at: number; seriesId: string; points: number; picks: SeriesPick[]; bigCaptain: boolean };

/** The feed for a gameweek, newest first. */
export function feed(gameweek: FeedGameweek, weeks: readonly ManagerWeek[], settings: FeedSettings): FeedItem[] {
  const items = weeks.flatMap((week) => [...movesItem(week, gameweek), ...gameweek.series.flatMap((one) => seriesItem(week, one, settings))]);
  return items.sort((a, b) => b.at - a.at);
}

/** The manager's moves at the deadline; nothing when they made no transfer and played no buff
 *  (Craig, 9 Dec 2026). */
function movesItem(week: ManagerWeek, { deadline, series }: FeedGameweek): FeedItem[] {
  if (week.transfers.length === 0 && week.buff === null) return [];
  const soFar = new Map<string, number>();
  for (const [key, points] of series.flatMap((one) => [...one.points])) soFar.set(key, (soFar.get(key) ?? 0) + points);
  const gains = swapGains(week.transfers, week.lineup, soFar);
  const swaps = week.transfers.map((transfer, i) => ({ out: transfer.out, in: transfer.in, soFar: gains[i]! }));
  return [{ kind: "moves", managerId: week.managerId, at: deadline, buff: week.buff, swaps }];
}

/** The manager's points from one series, and whether a Captain's in it are big; nothing when none of
 *  their line-up played in it. */
function seriesItem(week: ManagerWeek, series: FinishedSeries, settings: FeedSettings): FeedItem[] {
  const played = week.lineup.filter((scoring) => series.points.has(pickKey(scoring.pick)));
  if (played.length === 0) return [];
  const slots = lineupPoints(played, series.points, week.multipliers);
  const picks = slots.map(({ pick, points }): SeriesPick => {
    const by = week.multipliers.get(pickKey(pick));
    return { pick, points, ...(by !== undefined && { multiplied: { before: series.points.get(pickKey(pick))!, by } }) };
  });
  return [
    {
      kind: "seriesPoints",
      managerId: week.managerId,
      at: series.finishedAt,
      seriesId: series.id,
      points: sum(slots.map((slot) => slot.points)),
      picks,
      bigCaptain: slots.some((slot) => isCarrying(slot.pick, week.multipliers) && slot.points >= settings.bigCaptainPoints),
    },
  ];
}
