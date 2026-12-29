// The server's reads (convex/following) as Following's shapes: each followed manager's week scored on the week's
// games by the feed's own rules. Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { feed, type FeedItem as RuleItem, type SeriesPick } from "../../../convex/following/feed";
import type { WeekCheers } from "../../../convex/following/cheerStore";
import type { FollowedGameweek } from "../../../convex/following/weeks";
import { pickKey, PLAYER_ROLES, type Pick as SquadPick } from "../../../convex/squads/squad";
import { SEASON_DATA } from "../../../shared/region";
import { momentIn } from "../../parts";
import type { TeamCode } from "../../fixtures/week3";
import type { ShownWeek } from "../../server/liveWeek";
import { scoringLineup } from "../../server/myPoints";
import { idOfKey } from "../../server/week";
import type { FeedItem, FeedWeek, FollowingData, Manager, SeriesPlayer } from "./feed";

export type MyFollowing = NonNullable<FunctionReturnType<typeof api.following.page.myFollowing>>;

/** A gameweek of the managers you follow, with its games as they stand. */
export interface FollowedGames {
  followed: FollowedGameweek;
  games: ShownWeek;
}

const managersOf = (list: MyFollowing["following"]): Manager[] => list.map(({ entry, team }) => ({ id: entry, team }));

/** Where a pick stands in a row: by role, the coach last. */
const roleOrder = ({ role }: SquadPick) => (role === "coach" ? PLAYER_ROLES.length : PLAYER_ROLES.indexOf(role));

/** The page's data; `weeks` newest first. Only the newest's rows can be cheered (spec/14), and none before a line is approved;
 *  `cheers` is null before the first deadline. */
export function dataOf(lists: MyFollowing, weeks: readonly FollowedGames[], cheers: WeekCheers | null, zone: string): FollowingData {
  const feed = weeks.map((week) => feedWeek(week, cheers !== null && cheers.open && cheers.gameweek === week.followed.gameweek, zone));
  return {
    week: weeks[0]?.followed.gameweek,
    feed: feed.filter(({ items }) => items.length > 0),
    requests: managersOf(lists.requests),
    cheers: (cheers?.received ?? []).map(({ id, kind, text, from }) => ({ id, kind, text, from: { id: from.entry, team: from.team } })),
    moreCheers: cheers?.more ?? false,
    following: managersOf(lists.following),
    followers: managersOf(lists.followers),
    blocked: managersOf(lists.blocked),
    followCap: lists.followCap,
    captainMultiplier: SEASON_DATA.settings.carryMultiplier,
    sent: Object.fromEntries((cheers?.sent ?? []).map(({ entry, kind }) => [entry, kind])),
    receivers: receiversOf(feed.find(({ cheerable }) => cheerable)),
  };
}

/** Each manager's points so far in the week you can cheer, their rows' added up; the picker reads its lines itself. */
function receiversOf(week: FeedWeek | undefined): FollowingData["receivers"] {
  const receivers: FollowingData["receivers"] = {};
  for (const item of week?.items ?? []) {
    const { pointsSoFar } = receivers[item.manager.id] ?? { pointsSoFar: 0 };
    receivers[item.manager.id] = { pointsSoFar: pointsSoFar + (item.kind === "series" ? item.points : 0), lines: [] };
  }
  return receivers;
}

/** A gameweek of the feed: the series over so far, a live one not yet, then the moves at its deadline. */
function feedWeek({ followed, games }: FollowedGames, cheerable: boolean, zone: string): FeedWeek {
  const { managers, names, rules, deadline, gameweek } = followed;
  const over = new Map(games.series.filter((one) => one.state !== "live").map((one) => [one.id as string, one]));
  const series = [...over].map(([id, one]) => ({ id, finishedAt: one.endedAt ?? one.startedAt, points: new Map(one.picks.map(({ key, points }) => [key, points])) }));
  const weeks = managers.map((week) => ({
    ...scoringLineup({ ...week, rules }, games),
    managerId: week.entry as string,
    transfers: week.transfers,
    buff: week.buff?.effect ?? null,
  }));
  const byId = new Map(managers.map((week) => [week.entry as string, week]));
  const nameOf = new Map(names.map(({ key, name }) => [key, name]));
  const named = (pick: SquadPick) => ({ id: pick.id, name: nameOf.get(pickKey(pick)) ?? idOfKey(pickKey(pick)), team: pick.teamId as TeamCode });

  const player = ({ pick, points, multiplied }: SeriesPick): SeriesPlayer => ({ ...named(pick), points, ...(multiplied && pick.role !== "coach" && { captain: multiplied }) });
  const itemOf = (item: RuleItem): FeedItem => {
    const week = byId.get(item.managerId)!;
    const manager = { id: item.managerId, team: week.team };
    if (item.kind === "moves") {
      return {
        kind: "deadline",
        id: `${gameweek}-${item.managerId}`,
        manager,
        ...(item.buff && week.buffName && { buff: { name: week.buffName, effect: item.buff } }),
        transfers: item.swaps.length,
        ...(week.hits > 0 && { hit: week.hits * rules.hitPoints }),
        swaps: item.swaps.map((swap) => {
          const [out, into] = [named(swap.out), named(swap.in)];
          return { out: out.name, in: into.name, teams: { out: out.team, in: into.team }, ids: { out: out.id, in: into.id }, soFar: swap.soFar };
        }),
      };
    }
    const played = over.get(item.seriesId)!;
    return {
      kind: "series",
      id: `${item.seriesId}-${item.managerId}`,
      manager,
      points: item.points,
      home: played.teams[0] as TeamCode,
      away: played.teams[1] as TeamCode,
      score: played.score,
      bigCaptain: item.bigCaptain,
      players: [...item.picks].sort((a, b) => roleOrder(a.pick) - roleOrder(b.pick)).map(player),
      ...(played.endedAt !== undefined && { ended: { local: momentIn(played.endedAt, zone) } }),
    };
  };
  return {
    week: gameweek,
    notFinal: !games.final,
    deadline: { local: momentIn(deadline, zone, { date: true, dayName: false }) },
    cheerable,
    items: feed({ deadline, series }, weeks, SEASON_DATA.settings).map(itemOf),
  };
}
