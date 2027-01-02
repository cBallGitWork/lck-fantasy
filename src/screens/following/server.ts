// The server's reads (convex/following) as Following's shapes: each followed manager's week scored on the week's
// games by the feed's own rules. Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { feed, type FeedItem as RuleItem, type SeriesPick } from "../../../convex/following/feed";
import type { WeekCheers } from "../../../convex/following/cheerStore";
import type { FollowedGameweek } from "../../../convex/following/weeks";
import { lineupPoints } from "../../../convex/squads/carry";
import { pickKey, PLAYER_ROLES, type Pick as SquadPick } from "../../../convex/squads/squad";
import { SEASON_DATA } from "../../../shared/region";
import { sum } from "../../../shared/sum";
import { momentIn } from "../../parts";
import type { TeamCode } from "../../fixtures/week3";
import type { ShownWeek } from "../../server/liveWeek";
import { scoringLineup, weekPointsIn } from "../../server/myPoints";
import { cardOfKey, idOfKey } from "../../server/week";
import type { FeedItem, FeedWeek, FollowingData, Manager, SeriesPlayer } from "./feed";

export type MyFollowing = NonNullable<FunctionReturnType<typeof api.following.page.myFollowing>>;

/** A gameweek of the managers you follow, with its games as they stand. */
export interface FollowedGames {
  followed: FollowedGameweek;
  games: ShownWeek;
}

const managerOf = ({ entry, team, supports }: MyFollowing["following"][number]): Manager => ({ id: entry, team, ...(supports !== null && { supports: supports as TeamCode }) });

/** Where a pick stands in a row: by role, the coach last. */
const roleOrder = ({ role }: SquadPick) => (role === "coach" ? PLAYER_ROLES.length : PLAYER_ROLES.indexOf(role));

/** The page's data; `weeks` newest first. Only the newest's rows can be cheered (spec/14), and none before a line is approved;
 *  `cheers` is null before the first deadline. */
export function dataOf(lists: MyFollowing, weeks: readonly FollowedGames[], cheers: WeekCheers | null, zone: string): FollowingData {
  const following = lists.following.map(managerOf);
  const scored = weeks.map((week) => feedWeek(week, following, cheers !== null && cheers.open && cheers.gameweek === week.followed.gameweek, zone));
  const feed = scored.map(({ week }) => week);
  return {
    // The cheers' own week, as a feed week drops out when nobody you follow has a team in it (#1229).
    week: cheers?.gameweek ?? weeks[0]?.followed.gameweek,
    feed: feed.filter(({ items }) => items.length > 0),
    requests: lists.requests.map(managerOf),
    cheers: (cheers?.received ?? []).map(({ id, kind, text, from }) => ({ id, kind, text, from: managerOf(from) })),
    moreCheers: cheers?.more ?? false,
    following,
    waiting: lists.waiting.map(managerOf),
    followers: lists.followers.map(managerOf),
    blocked: lists.blocked.map(managerOf),
    followCap: lists.followCap,
    captainMultiplier: SEASON_DATA.settings.carryMultiplier,
    sent: Object.fromEntries((cheers?.sent ?? []).map(({ entry, kind }) => [entry, kind])),
    receivers: receiversOf(scored.find(({ week }) => week.cheerable)),
  };
}

/** Each manager in the week you can cheer with their points so far; the picker reads its lines itself. */
function receiversOf(scored: { week: FeedWeek; soFar: ReadonlyMap<string, number> } | undefined): FollowingData["receivers"] {
  if (scored === undefined) return {};
  const { week, soFar } = scored;
  return Object.fromEntries(week.items.map(({ manager }) => [manager.id, { pointsSoFar: soFar.get(manager.id) ?? 0, lines: [] }]));
}

/** A gameweek of the feed: the series over so far, a live one not yet, then the moves at its deadline; and each manager's
 *  points so far, scored as Points scores the week, each pick's series added up before any multiplier (spec/05, The Captain). */
function feedWeek({ followed, games }: FollowedGames, following: readonly Manager[], cheerable: boolean, zone: string): { week: FeedWeek; soFar: Map<string, number> } {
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
  const named = (pick: SquadPick) => ({ id: pick.id, name: nameOf.get(pickKey(pick)) ?? idOfKey(pickKey(pick)), team: pick.teamId as TeamCode, go: cardOfKey(pickKey(pick)) });

  const player = ({ pick, points, multiplied }: SeriesPick): SeriesPlayer => ({ ...named(pick), points, ...(multiplied && pick.role !== "coach" && { captain: multiplied }) });
  const itemOf = (item: RuleItem): FeedItem => {
    const week = byId.get(item.managerId)!;
    const manager = { ...following.find(({ id }) => id === item.managerId), id: item.managerId, team: week.team };
    if (item.kind === "moves") {
      return {
        kind: "deadline",
        id: `${gameweek}-${item.managerId}`,
        manager,
        ...(item.buff && week.buffName && { buff: { name: week.buffName, effect: item.buff } }),
        transfers: item.swaps.length,
        ...(week.hits > 0 && { hit: week.hits * rules.hitPoints }),
        swaps: [...item.swaps].sort((a, b) => roleOrder(a.in) - roleOrder(b.in)).map((swap) => {
          const [out, into] = [named(swap.out), named(swap.in)];
          return { out: out.name, in: into.name, teams: { out: out.team, in: into.team }, ids: { out: out.id, in: into.id }, go: { out: out.go, in: into.go }, soFar: swap.soFar };
        }),
      };
    }
    const played = over.get(item.seriesId)!;
    return {
      kind: "series",
      id: `${item.seriesId}-${item.managerId}`,
      manager,
      points: item.points,
      seriesId: item.seriesId,
      home: played.teams[0] as TeamCode,
      away: played.teams[1] as TeamCode,
      score: played.score,
      bigCaptain: item.bigCaptain,
      players: [...item.picks].sort((a, b) => roleOrder(a.pick) - roleOrder(b.pick)).map(player),
      ...(played.endedAt !== undefined && { ended: { local: momentIn(played.endedAt, zone) } }),
    };
  };
  const overPoints = weekPointsIn({ ...games, series: [...over.values()] });
  const soFar = new Map(weeks.map(({ managerId, lineup, multipliers }) => [managerId, sum(lineupPoints(lineup, overPoints, multipliers).map(({ points }) => points))]));
  const week: FeedWeek = {
    week: gameweek,
    notFinal: !games.final,
    deadline: { local: momentIn(deadline, zone) },
    cheerable,
    items: feed({ deadline, series }, weeks, SEASON_DATA.settings).map(itemOf),
  };
  return { week, soFar };
}
