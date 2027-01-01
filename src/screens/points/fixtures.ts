// Points' own made-up data: Weeks 1 and 2 final, and Week 3 at the picture's moment
// (docs/design/approved/points/points.html), built on src/fixtures/week3.ts, Week 3's games included.
// It stands in for the backend until a later issue wires real data (series and games #36,
// live points #34, final points and ranks #33).

import type { Ownership } from "../../../convex/gameweeks/starAndFlop";
import { lineScores, scoreCoachGame, scorePlayerGame } from "../../../convex/scoring/game";
import { pickFlop, pickKillers, pickStars } from "../../../convex/gameweeks/yourWeek";
import type { PlayerRole } from "../../../convex/squads/squad";
import { SEASON_DATA } from "../../../shared/region";
import { MY_LEAGUES, MY_OVERALL } from "../../fixtures/myLeagues";
import { playedFromSide, seriesById } from "../../fixtures/series";
import {
  CAPTAIN_MULTIPLIER,
  captained,
  COMPETITION,
  countedGames,
  figuresOf,
  perfectScoreIn,
  gameAt,
  SAMPLE_MANAGER,
  MY_PLAYERS,
  playerId,
  POINTS_SQUAD,
  POINTS_WEEK,
  seriesPoints,
  squadIn,
  WEEK1_PLAYED,
  WEEK1_SERIES,
  WEEK2_PLAYED,
  WEEK2_SERIES,
  WEEK3_GAMES,
  WEEK3_SERIES_AT_POINTS,
  LINE,
  type GameDetail,
  type Played,
  type PointsPick,
  type Series,
} from "../../fixtures/week3";
import { ordinal, sum, weekLine, weekSteps } from "../../parts";
import { PATHS, type Go } from "../../paths";
import { flexPlays, STARTER_SLOT_OF } from "../../rift";
import { workedLines, type WorkedLine } from "../../server/games";
import { EVERYONE, statsOf, weekPointsOf } from "../../fixtures/players";
import { TOP_MANAGER } from "../../fixtures/managers";
import type { PointsData, PointsPlayer, PointsStarter, StartedSeries, WeekPick } from "./types";

const SCORING = SEASON_DATA.settings.scoring;
/** Long enough that the gold mark was passed and no win was quick. */
const GAME_SECONDS = 2000;

/** A made-up game's scoring lines, each worth what the season's table gives it; none where the game's detail isn't made up. */
function workedOf({ role }: PointsPick, detail: GameDetail | undefined): WorkedLine[] {
  if (!detail) return [];
  const scored = (line: GameDetail["lines"][number]) => detail.lines.includes(line);
  const once = (line: GameDetail["lines"][number]) => (scored(line) ? 1 : 0);
  const over = { won: false, lengthSeconds: GAME_SECONDS };
  if (role === "coach") {
    const ours = { drakes: once(LINE.drakes), barons: once(LINE.baron), elders: once(LINE.elders) };
    return workedLines(lineScores(scoreCoachGame({ ...over, ...ours, firstTower: scored(LINE.firstTower), opponent: { drakes: 0, barons: 0, elders: 0 } }, SCORING.coach)));
  }
  const [kills, deaths, assists] = detail.kda ?? [0, 0, 0];
  const stats = {
    ...over, role: STARTER_SLOT_OF[role] as PlayerRole, kills, deaths, assists, goldLeadAt: once(LINE.gold), soloKills: once(LINE.solo), firstBlood: scored(LINE.firstBlood), biggestMultikill: 0, steals: once(LINE.steal),
    // No deaths in a game still being played isn't Deathless yet.
    playing: !scored(LINE.deathless),
  };
  return workedLines(lineScores(scorePlayerGame(stats, SCORING.player)));
}

function seriesOf(list: readonly Series[], pick: PointsPick, played: Played[number], details: GameDetail[] = []): StartedSeries {
  const row = seriesById(list, played.id);
  if (row.state === "next") throw new Error(`Series ${row.id} has not been played`);
  const side = playedFromSide(row, pick.team);
  const counted = countedGames(played.games);
  const games = played.games.map((points, index) => {
    const { won, clock } = gameAt(row, index, pick.team);
    return {
      game: index + 1,
      champion: details[index]?.champion,
      kda: details[index]?.kda,
      lines: workedOf(pick, details[index]),
      won,
      clock,
      points,
      counted: counted.has(index),
    };
  });
  return {
    id: row.id,
    day: row.day,
    opponent: side.opponent,
    score: side.score,
    state: row.state,
    coachResult: played.coachResult,
    points: seriesPoints(played.games, played.coachResult),
    games,
  };
}

function playerOf(list: readonly Series[], pick: PointsPick, games: Record<string, GameDetail[][]>): PointsPlayer {
  const series = pick.series.map((played, i) => seriesOf(list, pick, played, games[pick.name]?.[i]));
  return {
    name: pick.name,
    team: pick.team,
    role: pick.role,
    cardId: playerId(pick.name),
    mark: pick.mark,
    points: pick.subbedOut ? undefined : sum(series.map((s) => s.points)),
    // No week here plays a Bench Boost or makes an auto-sub, so only the seven count.
    counts: pick.slot !== "bench",
    satOut: series.length === 0,
    series,
  };
}

/** A player you don't own, as a week's Killers are picked from. */
interface Other {
  name: string;
  points: number;
  ownedPct: number;
}

/** The players and coaches you don't own who scored in a week: every page's week points and owned %. */
const othersIn = (week: number): Other[] =>
  EVERYONE.filter((p) => !MY_PLAYERS.has(p.name)).map((p) => ({ name: p.name, points: weekPointsOf(p.name, week), ownedPct: p.ownedPct }));

/** Your week (spec/12, Points, Your own week): the backend's own picks, run on the week's figures. */
function yourWeekOf(played: readonly PointsStarter[], others: readonly Other[]): WeekPick[] {
  const teamOf = (name: string) => played.find((p) => p.name === name)?.team ?? statsOf(name).team;
  const row = (name: string, points: number, ownedPct: number): Ownership => ({ key: name, points, effectiveOwnership: ownedPct / 100 });
  const mine = played.map((p) => {
    if (p.points === undefined) throw new Error(`No Your week figures for ${p.name}`);
    return row(p.name, p.points, statsOf(p.name).ownedPct);
  });
  const line = (label: WeekPick["label"]) => (one: Ownership): WeekPick => ({
    label,
    name: one.key,
    team: teamOf(one.key),
    points: one.points,
    ownedPct: Math.round(one.effectiveOwnership * 100),
  });
  const flop = pickFlop(mine);
  return [
    ...pickStars(mine, SEASON_DATA.settings.yourWeek.picks).map(line("Star")),
    ...(flop ? [line("Flop")(flop)] : []),
    ...pickKillers(others.map((o) => row(o.name, o.points, o.ownedPct)), SEASON_DATA.settings.yourWeek.picks).map(line("Killer")),
  ];
}

/** What a week adds to its series and squad: its head's figures and the players you don't own. */
interface WeekFacts {
  week: number;
  series: readonly Series[];
  squad: PointsPick[];
  /** Each game's champion, K/D/A and lines, where the week has them. */
  games?: Record<string, GameDetail[][]>;
}

/** The weeks Points can show, first to latest; the latest is where `/points` opens. */
const WEEKS: WeekFacts[] = [
  {
    week: 1,
    series: WEEK1_SERIES,
    squad: squadIn(WEEK1_PLAYED),
  },
  {
    week: 2,
    series: WEEK2_SERIES,
    squad: squadIn(WEEK2_PLAYED),
  },
  {
    week: POINTS_WEEK.week,
    series: WEEK3_SERIES_AT_POINTS,
    squad: POINTS_SQUAD,
    games: WEEK3_GAMES,
  },
];

/** The week's ‹ and ›, by the router: the week in the path (`/points/2`). */
function weekNav(week: number, latest: number) {
  const to = (n: number): Go => ({ to: PATHS.pointsWeek, params: { week: String(n) } });
  return { label: weekLine(COMPETITION, week), ...weekSteps(week, latest, to) };
}

function pointsWeek(facts: WeekFacts, latest: number): PointsData {
  const { series: list, squad, games = {} } = facts;
  const starters = squad.flatMap((pick): PointsStarter[] => {
    if (pick.slot === "bench") return [];
    const player = playerOf(list, pick, games);
    const plays = flexPlays(pick.slot, pick.role);
    if (pick.mark !== "C") return [{ ...player, slot: pick.slot, plays }];
    // The Captain's points ×1.5, a minus towards zero (spec/05-scoring.md); his own are already the result.
    if (player.points === undefined) return [{ ...player, slot: pick.slot, plays }];
    const captain = { before: player.points, by: CAPTAIN_MULTIPLIER };
    return [{ ...player, slot: pick.slot, plays, points: captained(player.points), captain }];
  });
  const live = list.find((s) => s.state === "live");
  const { average, highest } = figuresOf(facts.week);
  return {
    team: SAMPLE_MANAGER.team,
    week: weekNav(facts.week, latest),
    weekNumber: facts.week,
    total: sum(starters.map((p) => p.points ?? 0)),
    final: list.every((s) => s.state === "final"),
    average,
    highest: { points: highest, by: TOP_MANAGER.id },
    perfect: perfectScoreIn(facts.week),
    live: live?.liveGame ? { home: live.home, away: live.away, game: live.liveGame } : undefined,
    starters,
    bench: squad.filter((p) => p.slot === "bench").map((p) => playerOf(list, p, games)),
    yourWeek: yourWeekOf(starters.filter((p) => p.points !== undefined), othersIn(facts.week)),
    overall: MY_OVERALL,
    leagues: MY_LEAGUES.map((l) => ({ id: l.id, name: l.name, rank: ordinal(l.rank), move: l.move })),
    tierGaps: { promote: { points: 6, tier: { tier: "diamond", division: 4 } }, demote: { points: 5, tier: { tier: "emerald", division: 2 } } },
    series: list,
  };
}

/** The latest week, where `/points` opens. */
export const LATEST_WEEK = Math.max(...WEEKS.map((w) => w.week));

/** Points by week number, Weeks 1 to the latest. */
export const POINTS_WEEKS: ReadonlyMap<number, PointsData> = new Map(WEEKS.map((w) => [w.week, pointsWeek(w, LATEST_WEEK)]));

/** The latest week: Week 3 at the picture's moment. */
export const POINTS_FIXTURE: PointsData = (() => {
  const latest = POINTS_WEEKS.get(LATEST_WEEK);
  if (!latest) throw new Error("No latest Points week");
  return latest;
})();
