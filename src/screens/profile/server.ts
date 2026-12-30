// The server's reads (convex/profile/page.ts) as the profile's shapes: the week on show scored on its games by the game's
// own code, as Points scores yours. Pure, so it is tested without a deployment.
import type { FollowRefusal } from "../../../convex/following/page";
import type { ManagerProfile, ProfileCheers, ProfileSwap, ProfileTransfers } from "../../../convex/profile/page";
import type { ManagerRegion } from "../../../convex/profile/regions";
import { WON_PER_M } from "../../../shared/money";
import type { TeamCode } from "../../fixtures/week3";
import { momentIn, refusalLine, seriesResult } from "../../parts";
import { flexPlays, RIFT_SLOT_OF, type SquadSlot } from "../../rift";
import { leagueName, rowOf, tierOf } from "../../server/leagues";
import type { ShownWeek } from "../../server/liveWeek";
import { scoredWeek, subbed, type MyPick, type MyWeek } from "../../server/myPoints";
import { pageId } from "../../server/week";
import { headFigures, type WeekFigures } from "../../server/weekFigures";
import type { TablePage } from "../../../convex/leagues/tablePage";
import type { FollowState, HistoryRow, PickSeries, PointsWeek, ProfileData, ProfilePick, Transfer, TransferWeek } from "./fixtures";
import { halvesOf } from "./regions";
import { followCapped, transfersCost, WORDS } from "./words";

/** What the page is drawn from; the shown week's reads are undefined while they load. */
export interface ProfileReads {
  profile: ManagerProfile;
  follow: FollowState;
  shown: number | undefined;
  week: MyWeek | undefined;
  games: ShownWeek | undefined;
  figures: WeekFigures | null | undefined;
  cheers: ProfileCheers | undefined;
  tableOf: (league: string) => TablePage | null | undefined;
  /** Each region the manager plays, for the top's halves; undefined while it loads. */
  regions?: readonly ManagerRegion[];
  zone: string;
}

/** Why Follow didn't go through. A block isn't said: it reads as any failure. */
export const refusedLine = (refusal: FollowRefusal) => (refusal.rule === "followCap" ? followCapped(refusal.cap) : refusalLine(refusal, {}, WORDS.followFailed));

const inM = (won: number | null) => (won === null ? undefined : won / WON_PER_M);

export function dataOf(reads: ProfileReads): Omit<ProfileData, "currentWeek"> {
  const { profile, follow, tableOf, regions, zone } = reads;
  const overall = profile.leagues.find(({ kind }) => kind === "overall");
  const table = overall && tableOf(overall.id);
  const row = rowOf(table, profile.entry);
  const standing = { tier: tierOf(row, table?.size ?? 0), rank: row?.rank ?? null, move: row?.move ?? null };
  const halves = regions && halvesOf(regions, standing, tableOf);
  return {
    manager: { id: profile.entry, team: profile.team, country: profile.country, follow, overall: standing, ...(halves && { regions: halves }) },
    weeks: profile.weeks.map((week) => weekOf(week, reads)),
    history: historyOf(profile, row),
    buffsLeft: profile.buffsLeft,
    pastSeasons: profile.pastSeasons,
    transfers: profile.transfers.map((week) => transferWeek(week, zone)),
    leagues: profile.leagues.filter(({ kind }) => kind !== "overall").map((league) => {
      const place = rowOf(tableOf(league.id), profile.entry);
      return { id: league.id, name: leagueName(league), rank: place?.rank ?? null, move: place?.move ?? null };
    }),
  };
}

/** A week's points as stored; the one on show, once its games are read, scored on them with its team. */
function weekOf({ gameweek, points, final, buff }: ManagerProfile["weeks"][number], { shown, week, games, figures, cheers, zone }: ProfileReads): PointsWeek {
  const stored = { week: gameweek, ...(points !== null && { points }), final, ...(buff && { buff }) };
  if (gameweek !== shown) return stored;
  const { average, highest } = headFigures(figures ?? null);
  const scored = week && games && scoredWeek(week, games);
  const placed = scored && subbed(scored);
  return {
    ...stored,
    ...(average !== null && { average }),
    ...(highest && { highest: highest.points, ...(highest.by && { highestBy: highest.by }) }),
    ...(cheers && { cheers: cheers.list.map(({ kind, text, from }) => ({ kind, line: text, fromTeam: from })), ...(cheers.more && { moreCheers: true }) }),
    ...(placed && {
      points: scored.total,
      final: games.final,
      team: [
        ...placed.starters.map((one) => ({ ...pickOf(one, RIFT_SLOT_OF[one.slot], games, zone), plays: flexPlays(RIFT_SLOT_OF[one.slot], RIFT_SLOT_OF[one.pick.role]) })),
        ...placed.bench.map((one, i) => ({ ...pickOf(one, `bench${i + 1}` as SquadSlot, games, zone), plays: RIFT_SLOT_OF[one.pick.role] })),
      ],
    }),
  };
}

function pickOf({ pick, id, name, captain, points, before, by, played, autoSub }: MyPick & { autoSub?: true }, slot: SquadSlot, games: ShownWeek, zone: string): ProfilePick {
  // A played series is told from the team he played it for, which a late move can make other than the pick's.
  const from = (at: number, [first, second]: readonly [string, string], team = pick.teamId): PickSeries => ({ day: momentIn(at, zone, { time: false }), opponent: (first === team ? second : first) as TeamCode });
  return {
    slot,
    id,
    name,
    team: pick.teamId as TeamCode,
    ...(captain && { mark: "C" as const }),
    points,
    ...(autoSub && { autoSub }),
    ...(captain && by !== undefined && before !== undefined && { own: before, by }),
    series: [
      ...played.map(({ series, pick: his }) => {
        const [won, lost] = series.teams[0] === his.team ? series.score : [series.score[1], series.score[0]];
        return { ...from(series.startedAt, series.teams, his.team), result: seriesResult([won, lost], series.state === "live") };
      }),
      ...games.toCome.filter(({ teams }) => teams.includes(pick.teamId)).map(({ startsAt, teams }) => from(startsAt, teams)),
    ],
  };
}

/** History, newest first, each total up to its week. The ranks of a week still being played are Overall's as it stands. */
function historyOf({ weeks }: ManagerProfile, now: { rank: number; move: number | null } | undefined): HistoryRow[] {
  let total = 0;
  const oldestFirst = [...weeks].reverse().map((week): HistoryRow => {
    total += week.points ?? 0;
    const standing = week.final || week.points === null ? week : now;
    return {
      week: week.gameweek,
      ...(week.points !== null && { points: week.points, total }),
      weekRank: week.weekRank ?? undefined,
      overall: standing?.rank ?? undefined,
      move: standing?.move ?? undefined,
      transfers: week.transfers,
      ...(week.hit > 0 && { cost: week.hit }),
      bankM: inM(week.bank),
      valueM: inM(week.value),
      ...(week.buff && { buff: week.buff }),
    };
  });
  return oldestFirst.reverse();
}

const swapPick = ({ pick, name, won }: ProfileSwap["in"]) => ({ id: pageId(pick), name, team: pick.teamId as TeamCode, priceM: won / WON_PER_M });

const transferOf = ({ slot, out, in: into, gained }: ProfileSwap): Transfer => ({ slot: RIFT_SLOT_OF[slot], out: swapPick(out), in: swapPick(into), gained: gained ?? undefined });

const transferWeek = ({ gameweek, at, buff, hits, unlimited, swaps }: ProfileTransfers, zone: string): TransferWeek => ({
  week: gameweek,
  ...(at !== null && { at: { local: momentIn(at, zone) } }),
  cost: transfersCost({ buff, hits, unlimited, made: swaps.length }),
  transfers: swaps.map(transferOf),
});
