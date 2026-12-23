// The server's reads (convex/gameweeks/myPoints.ts) as Points' shapes: the manager's own week scored on the
// week's played games by the game's own code. Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { PlayedGame } from "../../../convex/gameweeks/myPoints";
import type { MyLeague } from "../../../convex/leagues/page";
import type { Standings } from "../../../convex/leagues/standings";
import { tierGaps, type TierGaps } from "../../../convex/leagues/tiers";
import { buffLineup } from "../../../convex/squads/buffs";
import { captainsOf, lineupPoints } from "../../../convex/squads/carry";
import { pickKey, pickKeysOf, playerKey, type Pick as SquadPick } from "../../../convex/squads/squad";
import { addTo } from "../../../shared/addTo";
import { TIER_CUTOFFS } from "../../../shared/region";
import { SECONDS_PER_MINUTE } from "../../../shared/time";
import { LINE, type LineWord } from "../../fixtures/games";
import { count, momentIn, NONE, sum, weekLine, weekSteps, type SeriesRow } from "../../parts";
import { PATHS, type Go } from "../../paths";
import { flexPlays, RIFT_SLOT_OF } from "../../rift";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import type { ShownGame, ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { pageId, splitName } from "../../server/week";
import type { ComingSeries, PointsData, PointsPlayer, StartedSeries } from "./types";

/** The manager's week. */
export type MyPoints = NonNullable<FunctionReturnType<typeof api.gameweeks.myPoints.myWeekPoints>>;

/** A penta's size, over a quadra's. */
const PENTA = 5;

/** The scoring lines a game shows as words; kills, assists and deaths have their own columns. */
const LINE_WORD: Partial<Record<PlayedGame["lines"][number], LineWord>> = {
  goldLeadAt: LINE.gold,
  soloKill: LINE.solo,
  firstBlood: LINE.firstBlood,
  deathless: LINE.deathless,
  steal: LINE.steal,
  firstTower: LINE.firstTower,
  mostDrakes: LINE.drakes,
  mostBarons: LINE.baron,
  mostElders: LINE.elders,
  quickWin: LINE.quickWin,
};

const wordsOf = ({ lines, player }: ShownGame): LineWord[] =>
  lines.flatMap((line) => (line === "multikill" ? [player?.multikill === PENTA ? LINE.penta : LINE.quadra] : (LINE_WORD[line] ?? [])));

/** A game's clock, as a live one shows it: `14:20`. */
const clockOf = (seconds: number) => `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;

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
    games: played.games.map((game) => ({ game: game.game, champion: game.player?.champion, kda: game.player?.kda, lines: wordsOf(game), won: game.won, clock: game.lengthSeconds === undefined ? undefined : clockOf(game.lengthSeconds), points: game.points, counted: game.counted })),
  };
}

/** A series still to come, for a player on `team`. */
const comingSeries = ({ id, startsAt, teams: [first, second] }: ToCome, team: string, zone: string): ComingSeries => ({
  id, day: momentIn(startsAt, zone, { time: false }), opponent: team === first ? second : first, state: "next", local: momentIn(startsAt, zone, { day: false }),
});

/** A series in the week's panel. */
function seriesRow(series: ShownSeries | ToCome, zone: string): SeriesRow {
  const at = "score" in series ? series.startedAt : series.startsAt;
  const [home, away] = series.teams;
  const row = { id: series.id, day: momentIn(at, zone, { time: false }), local: momentIn(at, zone, { day: false }), home, away };
  return "score" in series ? { ...row, score: series.score, state: series.state } : { ...row, state: "next" };
}

/** Your rank in each league from its season table, and under Overall both tier gaps; no rank yet reads as a dash. */
export function leaguesOf(leagues: readonly MyLeague[], tableOf: (league: string) => Standings | null | undefined): Pick<PointsData, "leagues" | "tierGaps"> {
  let gaps: TierGaps = { promote: null, demote: null };
  const ranks = leagues.map((league) => {
    const table = tableOf(league.id);
    const mine = myRow(table);
    const overall = league.kind === "overall";
    const rows = table?.rows ?? [];
    if (overall && mine) gaps = tierGaps(rows.map(({ entry, rank, total }) => ({ entryId: entry, rank, total })), mine.entry, TIER_CUTOFFS);
    return {
      name: leagueName(league),
      ...(overall && { tier: tierOf(mine?.rank ?? null, rows.length) }),
      rank: mine ? count(mine.rank) : NONE,
      move: mine?.move ?? null,
    };
  });
  return { leagues: ranks, tierGaps: gaps };
}

/** Points' week. Auto-subs are made once it is final (spec/01), so until then each starter stands. The Average, the
 *  Highest, the average Captain and Your week wait for the server to keep them. */
export function dataOf(mine: MyPoints, week: NonNullable<MyPoints["week"]>, weeks: NonNullable<MyPoints["weeks"]>, games: ShownWeek, zone: string): Omit<PointsData, "leagues" | "tierGaps"> {
  const { squad, armband, buff, hits, rules } = week;
  const played = new Map<string, { series: ShownSeries; pick: ShownPick }[]>();
  for (const series of games.series) for (const pick of series.picks) addTo(played, pick.key, { series, pick });
  const weekPoints = new Map([...played].map(([key, all]) => [key, sum(all.map((one) => one.pick.points))]));
  const { lineup, multipliers } = buffLineup(buff, squad, armband, games.final ? new Set(played.keys()) : pickKeysOf(squad), rules.captainMultiplier);
  const scored = new Map(lineupPoints(lineup, weekPoints, multipliers).map((one) => [pickKey(one.pick), one.points]));
  const names = new Map(week.names.map(({ key, name }) => [key, name]));
  const captains = new Set(captainsOf(armband).map(playerKey));

  const playerOf = (pick: SquadPick): PointsPlayer & { captain?: { before: number; by: number; average: null } } => {
    const key = pickKey(pick);
    const all = played.get(key) ?? [];
    const by = multipliers.get(key);
    return {
      name: names.get(key) ?? pick.id,
      team: pick.teamId,
      role: RIFT_SLOT_OF[pick.role],
      cardId: pageId(pick),
      ...(captains.has(key) && { mark: "C" as const }),
      points: all.length === 0 ? undefined : (scored.get(key) ?? weekPoints.get(key)),
      counts: scored.has(key),
      satOut: all.length === 0 && games.final,
      series: [
        ...all.map((one) => startedSeries(one.series, one.pick, zone)),
        ...games.toCome.filter(({ teams }) => teams.includes(pick.teamId)).map((one) => comingSeries(one, pick.teamId, zone)),
      ],
      ...(by !== undefined && all.length > 0 && { captain: { before: weekPoints.get(key)!, by, average: null } }),
    };
  };
  const live = games.series.find((series) => series.live !== undefined);
  const to = (n: number): Go => ({ to: PATHS.pointsWeek, params: { week: String(n) } });
  return {
    team: mine.teamName,
    hangul: mine.banner ?? undefined,
    week: { label: weekLine(splitName(week.split), week.gameweek), ...weekSteps(week.gameweek, weeks.latest, to, weeks.first) },
    weekNumber: week.gameweek,
    total: sum([...scored.values()]) - hits * rules.hitPoints,
    final: games.final,
    average: null,
    highest: null,
    live: live?.live && { home: live.teams[0], away: live.teams[1], game: live.live.game },
    starters: squad.starters.map(({ slot, pick }) => ({ ...playerOf(pick), slot: RIFT_SLOT_OF[slot], plays: flexPlays(RIFT_SLOT_OF[slot], RIFT_SLOT_OF[pick.role]) })),
    bench: squad.bench.map(playerOf),
    yourWeek: [],
    series: [...games.series, ...games.toCome].map((series) => seriesRow(series, zone)),
  };
}
