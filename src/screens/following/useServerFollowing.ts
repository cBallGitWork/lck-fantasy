import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { useZone } from "../../parts";
import { useShownWeek } from "../../server/useShownWeek";
import type { FollowingData } from "./feed";
import { dataOf, type FollowedGames } from "./server";

const weeksQuery = api.following.weeks.followedWeeks;

/**
 * Following's data from the server, undefined while it loads: who you follow, who asks and who follows you; the feed of
 * the latest gameweek past its deadline and, with `before`, the one before it, scored on their games, a live one's as
 * each series ends; and the latest gameweek's cheers and jeers.
 */
export function useServerFollowing({ before: withBefore }: { before: boolean }): FollowingData | undefined {
  const lists = useQuery(api.following.page.myFollowing, REGION_SEASON);
  const latest = useQuery(weeksQuery, REGION_SEASON);
  const before = useQuery(weeksQuery, withBefore && latest && latest.latest > 1 ? { ...REGION_SEASON, gameweek: latest.latest - 1 } : "skip");
  const cheers = useQuery(api.following.cheerStore.myCheers, REGION_SEASON);
  // With nobody followed in a week, its games aren't read.
  const latestGames = useShownWeek(latest?.managers.length ? latest : null);
  const beforeGames = useShownWeek(before?.managers.length ? before : null);
  const zone = useZone();

  const read = [
    { followed: latest, games: latestGames },
    { followed: before, games: beforeGames },
  ];
  const loading = read.some(({ followed, games }) => followed && followed.managers.length > 0 && games === undefined);
  if (!lists || latest === undefined || cheers === undefined || loading) return undefined;
  const weeks = read.filter((week): week is FollowedGames => Boolean(week.followed && week.games));
  return dataOf(lists, weeks, cheers, zone);
}
