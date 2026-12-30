// The break between two splits (spec/03; convex/gameweeks/betweenSplits.ts) as the pages show it.
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { BetweenSplits } from "../../convex/gameweeks/betweenSplits";
import { REGION_SEASON, SPLIT_COUNT } from "../../shared/region";
import { momentIn, useDeadline } from "../parts";
import type { NextSplit } from "../rift";
import { useClock } from "./useClock";

/** The break: the split that ended, its last gameweek, and the next, null until its dates are out. */
export interface ShownBreak {
  over: string;
  gameweek: number;
  /** The next, by its number too. */
  next: (NextSplit & { number: number }) | null;
  teams: BetweenSplits["teams"];
}

/** Whether `at` is in the break: from a split's last final gameweek until the next one's transfers open. After the
 *  season's last split it is the season's end, not a break. */
export const inBreak = ({ split, next }: Pick<BetweenSplits, "split" | "next">, at: number, splits = SPLIT_COUNT) => (next === null ? split < splits : at < next.opensAt);

/** The break with its times in `zone`. */
export const breakOf = ({ name, gameweek, next, teams }: BetweenSplits, countdown: string, zone: string): ShownBreak => {
  const when = (at: number) => momentIn(at, zone, { date: true, dayName: false });
  return { over: name, gameweek, teams, next: next && { number: next.split, split: next.name, opens: when(next.opensAt), countdown, firstDeadline: when(next.deadline) } };
};

/** The break as it stands, counting down; null outside one, undefined while it loads. It ends on an open page as transfers open.
 *  With `lastDays`, a split's last days, as the break's page shows them to a manager with no team that split; nothing read with `null`. */
export function useBetweenSplits(zone: string, which: "betweenSplits" | "lastDays" | null = "betweenSplits"): ShownBreak | null | undefined {
  const read = useQuery(api.gameweeks.betweenSplits[which ?? "betweenSplits"], which === null ? "skip" : REGION_SEASON);
  const now = useClock(read?.simNow ?? null);
  const { countdown } = useDeadline({ at: new Date(read?.next?.opensAt ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  if (!read) return read;
  return inBreak(read, now()) ? breakOf(read, countdown, zone) : null;
}
