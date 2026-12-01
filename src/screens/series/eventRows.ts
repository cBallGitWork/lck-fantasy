// Events, the Series page's first tab (spec/12, Series page): a row a scoring line somebody earned,
// as FPL lists a finished match's, each team's names either side.

import { COACH_EVENTS, PLAYER_EVENTS, type CoachEvent, type Person, type PlayedSeries, type PlayerEvent, type TeamSheet } from "./types";

/** A player who earned the line, and how many times across the series: `Faker (2)`. */
export interface Earner {
  person: Person;
  count: number;
}

/** A coach who earned the line, and the games he earned it in (1-based): `kkOma Game 1 Game 2`. */
export interface CoachEarner {
  person: Person;
  games: number[];
}

export type EventRow =
  | { kind: "player"; event: PlayerEvent; home: Earner[]; away: Earner[] }
  | { kind: "coach"; event: CoachEvent; home: CoachEarner | null; away: CoachEarner | null };

/** While live, solo kills and steals wait for the final, their rows with them (spec/11). */
const AT_FINAL: readonly PlayerEvent[] = ["solo", "steal"];

function earners(team: TeamSheet, event: PlayerEvent): Earner[] {
  return team.players
    .map((p) => ({ person: p, count: p.games.reduce((n, game) => n + (game?.lines.filter((l) => l === event).length ?? 0), 0) }))
    .filter((e) => e.count > 0);
}

function coachEarner(team: TeamSheet, event: CoachEvent): CoachEarner | null {
  const games = team.coach.games.flatMap((game, i) => (game.lines.includes(event) ? [i + 1] : []));
  return games.length ? { person: team.coach, games } : null;
}

/** The series' events in Events' order, players' then the coach's; only a line somebody earned shows. */
export function eventsOf(series: PlayedSeries, live: boolean): EventRow[] {
  const players = PLAYER_EVENTS.filter((event) => !(live && AT_FINAL.includes(event)))
    .map((event): EventRow => ({ kind: "player", event, home: earners(series.home, event), away: earners(series.away, event) }))
    .filter((row) => row.kind === "player" && (row.home.length > 0 || row.away.length > 0));
  const coaches = COACH_EVENTS.map((event): EventRow => ({ kind: "coach", event, home: coachEarner(series.home, event), away: coachEarner(series.away, event) })).filter(
    (row) => row.kind === "coach" && (row.home !== null || row.away !== null),
  );
  return [...players, ...coaches];
}
