// The server's reads (convex/gameweeks/myPoints.ts) as Points' shapes: the manager's own week scored on the
// week's played games by the game's own code. Pure, so it is tested without a deployment.
import type { MyLeague } from "../../../convex/leagues/page";
import type { TablePage } from "../../../convex/leagues/tablePage";
import type { TierGaps } from "../../../convex/leagues/tiers";
import type { Ownership } from "../../../convex/gameweeks/starAndFlop";
import { pickKey, pickKeysOf } from "../../../convex/squads/squad";
import { yourWeek } from "../../../convex/gameweeks/yourWeek";
import { SEASON_DATA } from "../../../shared/region";
import { momentIn, NONE, ordinal, weekLine, weekSteps } from "../../parts";
import { PATHS, type Go } from "../../paths";
import { flexPlays, RIFT_SLOT_OF } from "../../rift";
import { clockOf, seriesRow, workedLines } from "../../server/games";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import type { ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { scoredWeek, scoringLineup, subbed, weekPointsIn, type MyPick, type MyPoints, type MyWeek } from "../../server/myPoints";
import { cardOfKey, idOfKey, splitName, type OnSale } from "../../server/week";
import { headFigures, ownershipIn, perfectNow, wholePct, type PerfectRules, type WeekFigures } from "../../server/weekFigures";
import type { ComingSeries, PointsData, PointsPlayer, PointsStarter, StartedSeries, WeekPick } from "./types";

/** A series from a pick's side: his team's games won first. */
function startedSeries(series: ShownSeries, played: ShownPick, zone: string): StartedSeries {
  const [first, second] = series.teams;
  const home = played.team === first;
  const [won, lost] = series.score;
  return {
    id: series.id,
    day: momentIn(series.startedAt, zone, { time: false }),
    opponent: home ? second : first,
    score: home ? [won, lost] : [lost, won],
    state: series.state,
    coachResult: played.coachResult,
    points: played.points,
    games: played.games.map((game) => ({ game: game.game, champion: game.player?.champion, kda: game.player?.kda, lines: workedLines(game), won: game.won, clock: game.live && clockOf(game.lengthSeconds), points: game.points, counted: game.counted })),
  };
}

/** A series still to come, for a player on `team`. */
const comingSeries = ({ id, startsAt, teams: [first, second] }: ToCome, team: string, zone: string): ComingSeries => ({
  id, day: momentIn(startsAt, zone, { time: false }), opponent: team === first ? second : first, state: "next", local: momentIn(startsAt, zone, { day: false }),
});

/** No tier line to show: before you hold a tier, or before the table loads. */
const NO_GAPS: TierGaps = { promote: null, demote: null };

/** Your rank in each league but Overall from your row on its season table, no rank yet a dash; your place on Overall,
 *  and both its tier gaps as the server read them. */
export function leaguesOf(leagues: readonly MyLeague[], tableOf: (league: string) => TablePage | null | undefined): Pick<PointsData, "overall" | "leagues" | "tierGaps"> {
  let gaps: TierGaps = NO_GAPS;
  let overall: PointsData["overall"];
  const ranks = leagues.flatMap((league) => {
    const table = tableOf(league.id);
    const mine = myRow(table);
    if (league.kind !== "overall") return [{ id: league.id, name: leagueName(league), rank: mine ? ordinal(mine.rank) : NONE, move: mine?.move ?? null }];
    gaps = table?.tierGaps ?? NO_GAPS;
    overall = { tier: tierOf(mine, table?.size ?? 0), rank: mine?.rank ?? null, move: mine?.move ?? null };
    return [];
  });
  return { overall, leagues: ranks, tierGaps: gaps };
}

/** Your week (spec/12, Points, Your own week), by the game's own picks, among those who have played: his points
 *  move with each reading, his effective ownership is the week's. None before the week's figures are in. */
function yourWeekOf(week: MyWeek, games: ShownWeek, figures: WeekFigures | null, nameOf: (key: string) => string): WeekPick[] {
  const ownedOf = ownershipIn(figures);
  if (ownedOf === null) return [];
  const played = new Map<string, { team: string; points: number }>();
  for (const { key, team, points } of games.series.flatMap(({ picks }) => picks)) played.set(key, { team, points: (played.get(key)?.points ?? 0) + points });
  const { lineup, multipliers } = scoringLineup(week, games);
  const ownership = new Map([...played].map(([key, { points }]) => [key, { key, points, effectiveOwnership: ownedOf(key) }]));
  const own = { lineup: lineup.filter(({ pick }) => played.has(pickKey(pick))), multipliers, squad: pickKeysOf(week.squad), played: new Set(played.keys()) };
  const { stars, flop, killers } = yourWeek(ownership, own, null, SEASON_DATA.settings.yourWeek);
  const line = (label: WeekPick["label"]) => (one: Ownership): WeekPick => ({ label, id: idOfKey(one.key), name: nameOf(one.key), team: played.get(one.key)!.team, go: cardOfKey(one.key), points: one.points, ownedPct: wholePct(one.effectiveOwnership) });
  return [...stars.map(line("Star")), ...(flop ? [line("Flop")(flop)] : []), ...killers.map(line("Killer"))];
}

/** What Points' week is drawn from; `figures` is null before the week's are in, `nameOf` names a pick by his key. */
export interface PointsReads {
  mine: MyPoints;
  week: MyWeek;
  weeks: NonNullable<MyPoints["weeks"]>;
  games: ShownWeek;
  figures: WeekFigures | null;
  /** What the Perfect score is worked out on; null before the week's figures are in. */
  perfectRules: PerfectRules | null;
  nameOf: (key: string) => string;
  zone: string;
}

/** Everyone's name by his key: those on sale, else your squad's own, else the id he goes by. */
export function namesFrom(week: MyWeek, onSale: OnSale): (key: string) => string {
  const names = new Map([...week.names.map(({ key, name }) => [key, name] as const), ...onSale.map((pick) => [pickKey(pick), pick.name] as const)]);
  return (key) => {
    const name = names.get(key);
    if (name === undefined) console.error(`No name for ${key}: neither in the squad nor on sale.`);
    return name ?? idOfKey(key);
  };
}

/** Points' week. */
export function dataOf({ mine, week, weeks, games, figures, perfectRules, nameOf, zone }: PointsReads): Omit<PointsData, "overall" | "leagues" | "tierGaps"> {
  const scored = scoredWeek(week, games);
  const { total } = scored;
  const { starters, bench } = subbed(scored);
  const playerOf = ({ pick, id, name, captain, points, before, by, counts, played, autoSub }: MyPick & { autoSub?: true }): PointsPlayer & Pick<PointsStarter, "captain"> => ({
    name,
    team: pick.teamId,
    role: RIFT_SLOT_OF[pick.role],
    cardId: id,
    ...(captain && { mark: "C" as const }),
    points,
    counts,
    ...(autoSub && { autoSub }),
    satOut: played.length === 0 && games.final,
    series: [
      ...played.map((one) => startedSeries(one.series, one.pick, zone)),
      ...games.toCome.filter(({ teams }) => teams.includes(pick.teamId)).map((one) => comingSeries(one, pick.teamId, zone)),
    ],
    ...(by !== undefined && before !== undefined && { captain: { before, by } }),
  });
  const live = games.series.find((series) => series.live !== undefined);
  // The week's hit, as scoredWeek takes it off the total and entryGameweeks stores it (spec/03).
  const hit = week.hits * week.rules.hitPoints;
  const to = (n: number): Go => ({ to: PATHS.pointsWeek, params: { week: String(n) } });
  return {
    team: mine.teamName,
    week: { label: weekLine(splitName(week.split), week.gameweek), ...weekSteps(week.gameweek, weeks.latest, to, weeks.first) },
    weekNumber: week.gameweek,
    total,
    ...(hit > 0 && { hit: { points: hit, transfers: week.hits } }),
    final: games.final,
    ...headFigures(figures),
    perfect: perfectNow(figures, perfectRules, weekPointsIn(games)),
    live: live?.live && { home: live.teams[0], away: live.teams[1], game: live.live.game },
    starters: starters.map((one) => ({ ...playerOf(one), slot: RIFT_SLOT_OF[one.slot], plays: flexPlays(RIFT_SLOT_OF[one.slot], RIFT_SLOT_OF[one.pick.role]) })),
    bench: bench.map(playerOf),
    yourWeek: yourWeekOf(week, games, figures, nameOf),
    series: [...games.series, ...games.toCome].map((series) => seriesRow(series, zone)),
  };
}
