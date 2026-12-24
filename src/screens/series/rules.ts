// Events, the Series page's first tab (spec/12, Series page; approved/series/1440.png): a row an event
// somebody earned, as FPL lists a finished match's, each team's names either side of it; and who won a game.

import { LINE, type LineWord } from "../../fixtures/week3";
import type { MarkKind } from "./LineMark";
import type { CoachLine, Game, Person, PlayedSeries, TeamSheet } from "./types";
import { EVENT } from "./words";

/** Whether the team won the game; one still played, or whose winner isn't known yet, nobody has. */
export const gameWon = (game: Game, code: string) => "winner" in game && game.winner === code;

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

/** The coach's lines, under a rule after the players'. */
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

/** One name on an event's side: a player and how many times he earned it, or a coach and those games (1 on). */
export type EventName = { person: Person; count: number } | { person: Person; games: number[] };

export interface EventRow {
  kind: EventKind;
  /** The first coach line: a rule above it. */
  ruled: boolean;
  home: EventName[];
  away: EventName[];
}

/** A team's players who earned the line, each with how many times he did, as each solo kill and steal scores (spec/05); none is an empty side. */
const playersWith = (team: TeamSheet, line: LineWord): EventName[] =>
  team.players.flatMap((p) => {
    const count = p.games.flatMap((game) => game?.lines ?? []).filter((earned) => earned === line).length;
    return count > 0 ? [{ person: p, count }] : [];
  });

/** The coach, with the games his team earned the line in. */
function coachWith(coach: CoachLine, line: LineWord): EventName[] {
  const games = coach.games.flatMap((game, i) => (game.lines.includes(line) ? [i + 1] : []));
  return games.length > 0 ? [{ person: coach, games }] : [];
}

/** The series' events somebody earned, players' then the coach's; while live, solo kills and steals wait for the final. */
export function eventRows(series: PlayedSeries, live: boolean): EventRow[] {
  const shown = (kinds: readonly EventKind[], side: (team: TeamSheet, line: LineWord) => EventName[]) =>
    kinds
      .filter((kind) => !(live && kind.final))
      .map((kind) => ({ kind, home: side(series.home, kind.line), away: side(series.away, kind.line) }))
      .filter((row) => row.home.length > 0 || row.away.length > 0);
  const players = shown(PLAYER_EVENTS, playersWith).map((row) => ({ ...row, ruled: false }));
  const coach = shown(COACH_EVENTS, (team, line) => coachWith(team.coach, line)).map((row, i) => ({ ...row, ruled: i === 0 && players.length > 0 }));
  return [...players, ...coach];
}
