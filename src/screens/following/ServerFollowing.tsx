import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, LoadingPage, useSignIn } from "../../parts";
import { useShownWeek } from "../../server/useShownWeek";
// Before the page's own styles, as it loads the Rift's (tests/stylesOrder.test.ts).
import { dataOf, type FollowedGames } from "./server";
import { FollowingLists } from "./FollowingLists";
import { useServerCheers } from "./useServerCheers";

const weeksQuery = api.following.weeks.followedWeeks;

/**
 * Following on the server (spec/14): who you follow, who asks and who follows you, each key the server's own call; and
 * the feed, the latest gameweek past its deadline and the one before, scored on their games, the live one's as each series ends;
 * and the latest gameweek's cheers and jeers, sent from its rows.
 */
export function ServerFollowing() {
  const { teamName } = useSignIn();
  const lists = useQuery(api.following.page.myFollowing, REGION_SEASON);
  const latest = useQuery(weeksQuery, REGION_SEASON);
  const before = useQuery(weeksQuery, latest && latest.latest > 1 ? { ...REGION_SEASON, gameweek: latest.latest - 1 } : "skip");
  const cheers = useQuery(api.following.cheerStore.myCheers, REGION_SEASON);
  const picker = useServerCheers();
  // With nobody followed in a week, its games aren't read.
  const latestGames = useShownWeek(latest?.managers.length ? latest : null);
  const beforeGames = useShownWeek(before?.managers.length ? before : null);

  const accept = useMutation(api.following.page.acceptRequest);
  const drop = useMutation(api.following.page.dropFollower);
  const unfollow = useMutation(api.following.page.stopFollowing);
  const block = useMutation(api.following.page.blockManager);

  const read = [
    { followed: latest, games: latestGames },
    { followed: before, games: beforeGames },
  ];
  const loading = read.some(({ followed, games }) => followed && followed.managers.length > 0 && games === undefined);
  if (!lists || latest === undefined || cheers === undefined || loading) return <LoadingPage page="following" />;
  const weeks = read.filter((week): week is FollowedGames => Boolean(week.followed && week.games));
  // A call refused, as when a request was withdrawn as you pressed Accept, reaches the page's error report; the lists are live, so they already show it.
  const asked = (call: (args: { entry: Id<"entries"> }) => Promise<null>) => (id: string) => void call({ entry: id as Id<"entries"> });
  const data = dataOf(lists, weeks, cheers, browserZone());
  return (
    <FollowingLists
      data={data}
      onCheer={picker.open}
      sheet={picker.sheetOn(data)}
      account={teamName ?? null}
      onAccept={asked(accept)}
      onDecline={asked(drop)}
      onUnfollow={asked(unfollow)}
      onRemove={asked(drop)}
      onBlock={asked(block)}
    />
  );
}
