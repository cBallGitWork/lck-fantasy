// The made-up Split 1's group standings at the preview's moment (weeks.ts, NOW), worked from every
// series played so far, as the LCK hub, the Series page and Stats share them.

import { score, sum } from "../parts";
import type { TeamCode } from "./competition";
import { playedFromSide, seriesOf } from "./series";
import { WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, type Series } from "./weeks";

/** A team's series won and lost, sets won and lost, and its last five results, newest last. */
export interface Standing {
  team: TeamCode;
  won: number;
  lost: number;
  setsWon: number;
  setsLost: number;
  last5: string;
}

/** A group's name, in English and hangul, and its rows in table order. */
export interface StandingsGroup {
  name: string;
  hangul: string;
  rows: readonly Standing[];
}

/** The series played at the preview's moment, oldest first: Weeks 1 and 2, and Week 3's over so far. */
const PLAYED: readonly Series[] = [...WEEK1_SERIES, ...WEEK2_SERIES, ...WEEK3_SERIES_AT_POINTS].filter((s) => s.state === "final" || s.state === "notFinal");

/** A team's standing, worked from every series it has played. */
function standingFrom(team: TeamCode): Standing {
  const results = seriesOf(PLAYED, team).map((s) => playedFromSide(s, team).score);
  const won = results.filter(([us, them]) => us > them).length;
  return {
    team,
    won,
    lost: results.length - won,
    setsWon: sum(results.map(([us]) => us)),
    setsLost: sum(results.map(([, them]) => them)),
    last5: results
      .slice(-5)
      .map(([us, them]) => (us > them ? "W" : "L"))
      .join(""),
  };
}

/** Table order: series won, then the sets' difference, then sets won. */
const byTable = (a: Standing, b: Standing) => b.won - a.won || b.setsWon - b.setsLost - (a.setsWon - a.setsLost) || b.setsWon - a.setsWon;

const group = (name: string, hangul: string, teams: TeamCode[]): StandingsGroup => ({ name, hangul, rows: teams.map(standingFrom).sort(byTable) });

/** The two groups at the preview's moment, in table order. */
export const WEEK3_STANDINGS: readonly StandingsGroup[] = [
  group("Baron group", "바론 그룹", ["T1", "DK", "KRX", "NS", "BRO"]),
  group("Elder group", "장로 그룹", ["GEN", "HLE", "DNS", "KT", "BFX"]),
];

/** A team's standing; a team in no group is a broken fixture. */
export function standingOf(team: TeamCode): Standing {
  const found = WEEK3_STANDINGS.flatMap((g) => g.rows).find((r) => r.team === team);
  if (!found) throw new Error(`${team} is in no Week 3 group`);
  return found;
}

/** A team's series record: `4–1`. */
export function recordOf(team: TeamCode): string {
  const { won, lost } = standingOf(team);
  return score([won, lost]);
}

/** A team's record once a series not yet counted is over, won or lost: a later moment's picture. */
export function recordAfter(team: TeamCode, won: boolean): string {
  const standing = standingOf(team);
  return score([standing.won + (won ? 1 : 0), standing.lost + (won ? 0 : 1)]);
}

/** The games a team has played so far: its sets won and lost. */
export function gamesOf(team: TeamCode): number {
  const { setsWon, setsLost } = standingOf(team);
  return setsWon + setsLost;
}
