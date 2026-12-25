// Events, the Series page's second tab (spec/12, Series page; approved/series/1440-events.png): a row an event
// somebody earned, as FPL lists a finished match's, each team's names either side of it.

import { LINE, type LineWord } from "../../fixtures/week3";
import type { MarkKind } from "./LineMark";
import type { CoachLine, Person, PlayedSeries, TeamSheet } from "./types";
import { EVENT } from "./words";

/** An event: the scoring line it lists, its word and mark; `final` waits for the series to be final while live (spec/11). */
export interface EventKind {
  line: LineWord;
  word: string;
  mark: MarkKind;
  final?: true;
}

/** The players' events, in the picture's order. */
const PLAYER_EVENTS: readonly EventKind[] = [
  { line: LINE.firstBlood, word: EVENT.firstBlood, mark: "blood" },
  { line: LINE.solo, word: EVENT.solo, mark: "solo", final: true },
  { line: LINE.steal, word: EVENT.steal, mark: "steal", final: true },
  { line: LINE.quadra, word: EVENT.quadra, mark: "multi" },
  { line: LINE.penta, word: EVENT.penta, mark: "multi" },
  { line: LINE.gold, word: EVENT.gold, mark: "gold" },
  { line: LINE.deathless, word: EVENT.deathless, mark: "deathless" },
];

/** The coach's lines, under the coaches' strip after the players'. */
const COACH_EVENTS: readonly EventKind[] = [
  { line: LINE.firstTower, word: EVENT.firstTower, mark: "tower" },
  { line: LINE.drakes, word: EVENT.drakes, mark: "drake" },
  { line: LINE.baron, word: EVENT.baron, mark: "baron" },
  { line: LINE.elders, word: EVENT.elders, mark: "elder" },
  { line: LINE.quickWin, word: EVENT.quickWin, mark: "quick" },
];

const BY_LINE = new Map([...PLAYER_EVENTS, ...COACH_EVENTS].map((kind) => [kind.line, kind]));

/** The event a scoring line is listed as: its word and mark, as a coach's game cell draws it. A line with none throws, never drops off the page. */
export function eventOf(line: LineWord): EventKind {
  const kind = BY_LINE.get(line);
  if (!kind) throw new Error(`Series: the scoring line "${line}" has no event to list it as`);
  return kind;
}

/** A player on an event's side, and how many times he earned it. */
export interface EventName {
  person: Person;
  count: number;
}

/** An event the players earned: each side's names, the one with most first. */
export interface PlayerEvent {
  kind: EventKind;
  home: EventName[];
  away: EventName[];
}

/** A coach's line: the games each side's coach earned it in, 1 on. */
export interface CoachEvent {
  kind: EventKind;
  home: number[];
  away: number[];
}

/** A team's players who earned the line, most first, each with how many times he did, as each solo kill and steal scores (spec/05); none is an empty side. */
const playersWith = (team: TeamSheet, line: LineWord): EventName[] =>
  team.players
    .map((p) => ({ person: p, count: p.games.flatMap((game) => game?.lines ?? []).filter((earned) => earned === line).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

/** The games the coach's team earned the line in. */
const gamesWith = (coach: CoachLine, line: LineWord): number[] => coach.games.flatMap((game, i) => (game.lines.includes(line) ? [i + 1] : []));

/** The series' events somebody earned, the players' and the coaches'; while live, solo kills and steals wait for the final. */
export function eventsOf(series: PlayedSeries, live: boolean): { players: PlayerEvent[]; coaches: CoachEvent[] } {
  const { home, away } = series;
  const earned = <One>(kinds: readonly EventKind[], side: (team: TeamSheet, line: LineWord) => One[]) =>
    kinds
      .filter((kind) => !(live && kind.final))
      .map((kind) => ({ kind, home: side(home, kind.line), away: side(away, kind.line) }))
      .filter((row) => row.home.length > 0 || row.away.length > 0);
  return { players: earned(PLAYER_EVENTS, playersWith), coaches: earned(COACH_EVENTS, (team, line) => gamesWith(team.coach, line)) };
}
