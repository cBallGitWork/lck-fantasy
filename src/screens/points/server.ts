// The server's reads (convex/gameweeks/myPoints.ts) as Points' shapes: the manager's own week scored on the
// week's played games by the game's own code. Pure, so it is tested without a deployment.
import type { PlayedGame } from "../../../convex/gameweeks/myPoints";
import type { MyLeague } from "../../../convex/leagues/page";
import type { Standings } from "../../../convex/leagues/standings";
import { tierGaps, type TierGaps } from "../../../convex/leagues/tiers";
import { TIER_CUTOFFS } from "../../../shared/region";
import { SECONDS_PER_MINUTE } from "../../../shared/time";
import { LINE, type LineWord } from "../../fixtures/games";
import { count, momentIn, NONE, weekLine, weekSteps, type SeriesRow } from "../../parts";
import { PATHS, type Go } from "../../paths";
import { flexPlays, RIFT_SLOT_OF } from "../../rift";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import type { ShownGame, ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { scoredWeek, type MyPick, type MyPoints, type MyWeek } from "../../server/myPoints";
import { splitName } from "../../server/week";
import type { ComingSeries, PointsData, PointsPlayer, PointsStarter, StartedSeries } from "./types";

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

/** Points' week. The Average, the Highest, the average Captain and Your week wait for the server to keep them. */
export function dataOf(mine: MyPoints, week: MyWeek, weeks: NonNullable<MyPoints["weeks"]>, games: ShownWeek, zone: string): Omit<PointsData, "leagues" | "tierGaps"> {
  const { total, starters, bench } = scoredWeek(week, games);
  const playerOf = ({ pick, id, name, captain, points, before, by, counts, played }: MyPick): PointsPlayer & Pick<PointsStarter, "captain"> => ({
    name,
    team: pick.teamId,
    role: RIFT_SLOT_OF[pick.role],
    cardId: id,
    ...(captain && { mark: "C" as const }),
    points,
    counts,
    satOut: played.length === 0 && games.final,
    series: [
      ...played.map((one) => startedSeries(one.series, one.pick, zone)),
      ...games.toCome.filter(({ teams }) => teams.includes(pick.teamId)).map((one) => comingSeries(one, pick.teamId, zone)),
    ],
    ...(by !== undefined && before !== undefined && { captain: { before, by, average: null } }),
  });
  const live = games.series.find((series) => series.live !== undefined);
  const to = (n: number): Go => ({ to: PATHS.pointsWeek, params: { week: String(n) } });
  return {
    team: mine.teamName,
    hangul: mine.banner ?? undefined,
    week: { label: weekLine(splitName(week.split), week.gameweek), ...weekSteps(week.gameweek, weeks.latest, to, weeks.first) },
    weekNumber: week.gameweek,
    total,
    final: games.final,
    average: null,
    highest: null,
    live: live?.live && { home: live.teams[0], away: live.teams[1], game: live.live.game },
    starters: starters.map((one) => ({ ...playerOf(one), slot: RIFT_SLOT_OF[one.slot], plays: flexPlays(RIFT_SLOT_OF[one.slot], RIFT_SLOT_OF[one.pick.role]) })),
    bench: bench.map(playerOf),
    yourWeek: [],
    series: [...games.series, ...games.toCome].map((series) => seriesRow(series, zone)),
  };
}
