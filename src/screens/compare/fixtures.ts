// Compare's made-up data, as its approved picture draws it (docs/design/approved/compare/), at the
// preview's moment (src/fixtures/weeks.ts, NOW): Week 3 Saturday, T1 v DK live. Faker and kkOma are
// the cards' own; Chovy's and Ryu's figures are Stats', their series every page's. Only these four
// have lines until the backend (#36).

import { last3PlayedBy, rankAmong, roleCount } from "../../fixtures/players";
import { opponent, playedFromSide, seriesOf, weekOfSeries } from "../../fixtures/series";
import { gamesOf } from "../../fixtures/standings";
import { FAKER_SEASON, KKOMA_SEASON, T1_NEXT3, type T1MemberSeason } from "../../fixtures/t1Season";
import { pickedAt, playerId, statsOf, STATS_PLAYERS, type TeamCode } from "../../fixtures/week3";
import { WEEK4_SERIES } from "../../fixtures/weeks";
import type { OpponentSeries, Score } from "../../parts";
import type { PersonRole } from "../../rift";
import { canFace } from "./rules";

/** A series already played: its week and day, the opponent, the score with his team's games first, his points. */
export interface PastSeries {
  week: number;
  day: string;
  opponent: string;
  score: Score;
  points: number;
  /** Being played: no win or loss yet. */
  live?: boolean;
}

/** A series to come: its week and day, the opponent. */
export interface NextSeries {
  week: number;
  day: string;
  opponent: string;
}

/** One scoring line: its season total and points. A series line (a coach's won or lost) has no per-game figure. */
interface ScoringLine {
  line: string;
  total: number;
  /** None while a week of his is stored without points by line. */
  points: number | null;
  series?: boolean;
}

/** One side of Compare. */
export interface ComparePlayer {
  /** His card's param (`/player/faker`; a coach's his team's code on the server, `/coach/t1`). */
  id: string;
  name: string;
  team: string;
  role: PersonRole;
  games: number;
  /** Season points, his rank and how many he is ranked among (`2nd of 10 mids`); no points or rank before his first game. */
  season: { points: number | null; rank: number | null; among: number };
  /** None for one never priced (#1201). */
  priceM: number | null;
  /** His price's last move in m, up or down, if it has moved. */
  moveM?: number;
  /** None before the first deadline. */
  ownedPct: number | null;
  last3: PastSeries[];
  next3: NextSeries[];
  lines: ScoringLine[];
}

const NEXT_T1: NextSeries[] = T1_NEXT3.map(({ week, day, opponent }) => ({ week, day, opponent }));

/** A T1 member's side, from his card's season figures, his Pick Team price, and Stats. */
function t1Member(season: T1MemberSeason, role: PersonRole): ComparePlayer {
  const { name } = season;
  const pick = pickedAt(name);
  return {
    id: playerId(name),
    name,
    team: "T1",
    role,
    games: season.games,
    season: { points: statsOf(name).points, rank: season.place, among: season.of },
    priceM: pick.priceM,
    moveM: season.riseM,
    ownedPct: statsOf(name).ownedPct,
    last3: last3Of(name, "T1"),
    next3: NEXT_T1,
    lines: [...season.lines],
  };
}

/** His last three series, oldest first, with his points in each, every page's: T1 v DK so far. */
const last3Of = (name: string, team: TeamCode): PastSeries[] =>
  last3PlayedBy(name).map(({ series, points }) => ({ week: weekOfSeries(series.id), day: series.day, ...playedFromSide(series, team), points, ...(series.state === "live" && { live: true }) }));

/** Chovy's or Ryu's side: price, owned and season from Stats, games and series from every page's. */
function fromStats(name: string, next3: NextSeries[], lines: ScoringLine[]): ComparePlayer {
  const stats = statsOf(name);
  return {
    id: playerId(name),
    name,
    team: stats.team,
    role: stats.role,
    games: gamesOf(stats.team),
    season: { points: stats.points, rank: rankAmong(name, (p) => p.points), among: roleCount(name) },
    priceM: stats.priceM,
    ...(stats.move === 0 ? {} : { moveM: Math.sign(stats.move) * MOVE_M }),
    ownedPct: stats.ownedPct,
    last3: last3Of(name, stats.team),
    next3,
    lines,
  };
}

const NEXT_GEN: NextSeries[] = [
  { week: 4, day: "Thu 21 Jan", opponent: "BRO" },
  { week: 4, day: "Sat 23 Jan", opponent: "T1" },
  { week: 5, day: "Wed 27 Jan", opponent: "DNS" },
];

export const FAKER: ComparePlayer = t1Member(FAKER_SEASON, "mid");

/** A price's move this week, in m: Stats marks who rose and who fell. */
const MOVE_M = 0.5;

export const CHOVY: ComparePlayer = fromStats("Chovy", NEXT_GEN, [
  { line: "Kills", total: 70, points: 24 },
  { line: "Assists", total: 74, points: 12 },
  { line: "Deaths", total: 9, points: -2 },
  { line: "Gold lead at 15", total: 11, points: 11 },
  { line: "Solo kills", total: 8, points: 8 },
  { line: "First blood", total: 3, points: 3 },
  { line: "Deathless", total: 4, points: 4 },
  { line: "Quadra+", total: 1, points: 1 },
  { line: "Steals", total: 0, points: 0 },
]);

export const KKOMA: ComparePlayer = t1Member(KKOMA_SEASON, "coach");

/** GEN's six series won, none lost; his lines add up to Stats' 26. */
export const RYU: ComparePlayer = fromStats("Ryu", NEXT_GEN, [
  { line: "First tower", total: 5, points: 3 },
  { line: "Most drakes", total: 4, points: 3 },
  { line: "Most barons", total: 3, points: 2 },
  { line: "Most elders", total: 0, points: 0 },
  { line: "Quick win", total: 1, points: 0 },
  { line: "Series win", total: 6, points: 18, series: true },
  { line: "Series loss", total: 0, points: 0, series: true },
]);

/** Every player Compare has lines for, by name. */
export const COMPARE_PLAYERS: Record<string, ComparePlayer> = Object.fromEntries([FAKER, CHOVY, KKOMA, RYU].map((p) => [p.name, p]));

/** The made-up second player against `first`: the next one Compare has lines for, a coach only against a coach. */
export const fixtureSecond = (first: ComparePlayer): ComparePlayer | null =>
  Object.values(COMPARE_PLAYERS).find((p) => canFace(first, p)) ?? null;

/** A row of the second player's search: name, team, next series, price in m, season points. */
export interface SearchRow {
  id: string;
  name: string;
  team: string;
  role: PersonRole;
  /** None for one never priced (#1201). */
  priceM: number | null;
  /** None before his first game. */
  points: number | null;
  /** His next series, none once the split has no more. */
  next: readonly OpponentSeries[];
}

/** The search's players: the Stats picture's list. */
export const SEARCH_ROWS: SearchRow[] = STATS_PLAYERS.map(({ name, team, role, priceM, points }) => ({
  id: playerId(name),
  name,
  team,
  role,
  priceM,
  points,
  next: seriesOf(WEEK4_SERIES, team).map((s) => ({ day: s.day, opponent: opponent(s, team) })),
}));
