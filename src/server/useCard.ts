import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { PickTransfers } from "../../convex/gameweeks/allManagers";
import type { SeasonSchedule } from "../../convex/gameweeks/seasonSchedule";
import type { PickSeriesPoints, SeasonStats, StatsPick } from "../../convex/gameweeks/weekStats";
import { pickKey } from "../../convex/squads/squad";
import { REGION_SEASON } from "../../shared/region";
import { useSignIn, useZone } from "../parts";
import { BEST_GAMES, pickAt } from "./card";
import type { ShownWeek } from "./liveWeek";
import { useClock } from "./useClock";
import { useMyWeek } from "./useMyWeek";
import { useShownWeek } from "./useShownWeek";
import type { StoredNews } from "../../convex/world/news";
import { useNewsList } from "./news";
import type { ServerWeek } from "./week";

/** Everything a card reads: the season's stats and his row in them, his series, the schedule, this week's games, and
 *  the signed-in manager's week as Pick Team shows it (useMyWeek), null signed out or with no team. */
export interface CardReads {
  stats: SeasonStats;
  pick: StatsPick;
  stored: readonly PickSeriesPoints[];
  schedule: SeasonSchedule;
  week: ShownWeek;
  mine: ServerWeek | null;
  /** The region's news, his among it where an admin has written some. */
  news: readonly StoredNews[];
  /** His transfers in and out for the week whose deadline is next; null before the season's first deadline (spec/12). */
  transfers: PickTransfers | null;
  now: number;
  zone: string;
}

export type CardRead = { account: string | null } & ({ state: "loading" } | { state: "none" } | ({ state: "found" } & CardReads));

/** A card's reads by its address' id, open to a visitor: `none` where the season holds nobody by it (spec/12). With no
 *  `coach`, Compare's: a player's or a coach's. */
export function useCardReads(id: string, coach?: boolean): CardRead {
  const { signedIn } = useSignIn();
  const mineArgs = signedIn ? REGION_SEASON : "skip";
  const stats = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const schedule = useQuery(api.gameweeks.seasonSchedule.seasonSchedule, REGION_SEASON);
  const pick = stats ? pickAt(stats, id, coach) : undefined;
  const pickArgs = pick ? { ...REGION_SEASON, key: pickKey(pick) } : "skip";
  const stored = useQuery(api.gameweeks.weekStats.seasonSeries, pickArgs);
  const transfers = useQuery(api.gameweeks.allManagers.pickTransfers, pickArgs);
  const week = useShownWeek(schedule && { gameweek: schedule.gameweek, rules: { bestGames: BEST_GAMES } });
  const mine = useMyWeek(mineArgs).week;
  const account = useQuery(api.signIn.store.myTeam, mineArgs)?.teamName ?? null;
  const news = useNewsList();
  const now = useClock(schedule?.simNow ?? null);
  const zone = useZone();
  if (stats === null || schedule === null || (stats !== undefined && pick === undefined)) return { account, state: "none" };
  if (stats === undefined || schedule === undefined || pick === undefined || stored === undefined || transfers === undefined || week === undefined || news === undefined || (signedIn && mine === undefined)) return { account, state: "loading" };
  // Null is a season not stored, which `stats` has already answered as `none`; the two reads can only differ for a moment.
  return { account, state: "found", stats, pick, stored: stored ?? [], schedule, week, mine: mine ?? null, news, transfers, now: now(), zone };
}
