// One game's points, line by line (spec/05-scoring.md). The table is the competition's data:
// every line has its values and can be turned off, so a change needs no code, and a re-score runs
// this again over the stats kept as they arrived (ARCHITECTURE.md, Data).
import { sum } from "../../shared/sum";
import { SECONDS_PER_MINUTE } from "../../shared/time";
import type { PlayerRole } from "../squads/squad";

export interface PlayerGameStats {
  /** The role played in this game, not the listed one: a support playing top scores as a top. */
  role: PlayerRole;
  kills: number;
  deaths: number;
  assists: number;
  /** Gold against the lane opponent at 15:00; null when the source has none. A blank reading
   *  in a game past the mark scores 0 and does not hold the series back from final. */
  goldLeadAt: number | null;
  /** Whether his team won the game, and its length: a game over before the gold mark gives its
   *  winners the gold line (spec/05, Craig, 8 Dec 2026). */
  won: boolean;
  lengthSeconds: number;
  soloKills: number;
  /** The first blood's killer only; an assist on it scores nothing. */
  firstBlood: boolean;
  /** The biggest multikill in the game: 0 for none, 2 a double, up to 5 a penta. */
  biggestMultikill: number;
  /** Riot's count of objectives stolen, as it is: each Void Grub is one (Craig, 8 Dec 2026). */
  steals: number;
  /** True while the game is still being played: Deathless waits for its end, as a later death would
   *  take it back (spec/11, Live). Final stats leave it unset. */
  playing?: boolean;
}

interface Line {
  on: boolean;
}
/** "+1 per N", rounded down, capped at `max` points. */
interface PerLine extends Line {
  per: number;
  max: number;
}
interface RolePerLine extends Line {
  per: Record<PlayerRole, number>;
  max: number;
}
interface FlatLine extends Line {
  points: number;
}

export interface PlayerTable {
  kills: RolePerLine;
  assists: PerLine;
  /** Scored as minus points. */
  deaths: RolePerLine;
  /** Gold is read `atMinutes` into the game: 15 in spec/05, held as data (spec/11, Live). */
  goldLeadAt: FlatLine & { atMinutes: number };
  soloKill: FlatLine;
  firstBlood: FlatLine;
  deathless: FlatLine;
  /** Points for the biggest multikill only, keyed by its size (4 a quadra, 5 a penta). */
  multikill: Line & { points: Record<number, number> };
  steal: FlatLine;
}

export type PlayerLine = keyof PlayerTable;
type LinePoints<L extends string> = Record<L, number>;

const perPoints = (count: number, per: number, max: number) => Math.min(Math.floor(count / per), max);
const when = (line: Line, points: number) => (line.on ? points : 0);
const flat = (line: FlatLine, earned: boolean) => when(line, earned ? line.points : 0);

/** Ahead of the lane opponent at the gold mark; in a game over before it, on the winning side. */
export function goldLeadEarned(stats: PlayerGameStats, atMinutes: number): boolean {
  if (stats.lengthSeconds < atMinutes * SECONDS_PER_MINUTE) return stats.won;
  return (stats.goldLeadAt ?? 0) > 0;
}

export function scorePlayerGame(stats: PlayerGameStats, table: PlayerTable): LinePoints<PlayerLine> {
  return {
    kills: when(table.kills, perPoints(stats.kills, table.kills.per[stats.role], table.kills.max)),
    assists: when(table.assists, perPoints(stats.assists, table.assists.per, table.assists.max)),
    deaths: when(table.deaths, 0 - perPoints(stats.deaths, table.deaths.per[stats.role], table.deaths.max)),
    goldLeadAt: flat(table.goldLeadAt, goldLeadEarned(stats, table.goldLeadAt.atMinutes)),
    soloKill: when(table.soloKill, stats.soloKills * table.soloKill.points),
    firstBlood: flat(table.firstBlood, stats.firstBlood),
    deathless: flat(table.deathless, stats.deaths === 0 && stats.playing !== true),
    multikill: when(table.multikill, table.multikill.points[stats.biggestMultikill] ?? 0),
    steal: when(table.steal, stats.steals * table.steal.points),
  };
}

/** One side's objectives in a game. */
interface TeamObjectives {
  drakes: number;
  barons: number;
  elders: number;
}

export interface TeamGameStats extends TeamObjectives {
  won: boolean;
  lengthSeconds: number;
  firstTower: boolean;
  opponent: TeamObjectives;
}

/** A team's lines in a game for its coach, the other side's objectives beside them (spec/05, The coach). */
export function coachGameStats(
  ours: TeamObjectives & { won: boolean; firstTower: boolean },
  theirs: TeamObjectives,
  lengthSeconds: number,
): TeamGameStats {
  const { won, firstTower, drakes, barons, elders } = ours;
  return { won, lengthSeconds, firstTower, drakes, barons, elders, opponent: { drakes: theirs.drakes, barons: theirs.barons, elders: theirs.elders } };
}

export interface CoachTable {
  firstTower: FlatLine;
  /** "Most" is more than the opponent; a tie scores nobody (spec/05, The coach). */
  mostDrakes: FlatLine;
  mostBarons: FlatLine;
  mostElders: FlatLine;
  quickWin: FlatLine & { underMinutes: number };
}

export type CoachLine = keyof CoachTable;

/** A win inside the quick win's time. */
export const isQuickWin = (stats: TeamGameStats, underMinutes: number): boolean => stats.won && stats.lengthSeconds < underMinutes * SECONDS_PER_MINUTE;

export function scoreCoachGame(stats: TeamGameStats, table: CoachTable): LinePoints<CoachLine> {
  return {
    firstTower: flat(table.firstTower, stats.firstTower),
    mostDrakes: flat(table.mostDrakes, stats.drakes > stats.opponent.drakes),
    mostBarons: flat(table.mostBarons, stats.barons > stats.opponent.barons),
    mostElders: flat(table.mostElders, stats.elders > stats.opponent.elders),
    quickWin: flat(table.quickWin, isQuickWin(stats, table.quickWin.underMinutes)),
  };
}

/** Points by scoring line, one with none left out. */
export type LineWorth = Partial<Record<PlayerLine | CoachLine, number>>;

/** The lines that gave points, or took them, in the scoring table's order, and what each was worth. */
export function lineScores<Line extends PlayerLine | CoachLine>(scores: Record<Line, number>): { lines: Line[]; linePoints: LineWorth } {
  const lines = (Object.keys(scores) as Line[]).filter((line) => scores[line] !== 0);
  return { lines, linePoints: Object.fromEntries(lines.map((line) => [line, scores[line]])) };
}

export function total(lines: Record<string, number>): number {
  return sum(Object.values(lines));
}
