import type { ReactNode } from "react";
import { cx } from "../../parts";
import { Name } from "./Board";
import { eventsOf, type EventKind, type EventName } from "./events";
import "./events.css";
import { LineMark } from "./LineMark";
import type { PlayedSeries } from "./types";
import { countOf, gameName, WORDS } from "./words";

/** How many times a side earned an event (What binds 7): the higher is heavy, none light. */
const Count = ({ count, other }: { count: number; other: number }) => (
  <span className={cx("series__ev-count num", count > other && "series__ev-count--top", count === 0 && "series__ev-count--none")}>{count}</span>
);

/** An event (What binds 7 and 8): its mark and name in the spine, each side's count by it, then what each side earned it with. */
function EventRow({ kind, counts, home, away }: { kind: EventKind; counts: readonly [number, number]; home: ReactNode; away: ReactNode }) {
  const [ours, theirs] = counts;
  return (
    <div className="series__ev">
      <div className="series__ev-side series__ev-side--home">{home}</div>
      <Count count={ours} other={theirs} />
      <div className="series__ev-mid">
        <LineMark kind={kind.mark} square />
        <span>{kind.word}</span>
      </div>
      <Count count={theirs} other={ours} />
      <div className="series__ev-side series__ev-side--away">{away}</div>
    </div>
  );
}

/** A side's names on an event, `Faker ×2` when over one. */
const names = (team: string, earned: readonly EventName[]) =>
  earned.map(({ person, count }) => (
    <Name key={person.id} person={person} team={team}>
      {count > 1 && <b className="series__ev-times num">{countOf(count)}</b>}
    </Name>
  ));

/** The games a coach earned a line in, each on a quiet square. */
const gamesIn = (games: readonly number[]) => (
  <span className="series__ev-games">
    {games.map((n) => (
      <b key={n}>{gameName(n)}</b>
    ))}
  </span>
);

const total = (earned: readonly EventName[]) => earned.reduce((sum, { count }) => sum + count, 0);

/**
 * Events, the second tab (What binds 7, 8 and 18): a row an event somebody earned, both sides starting at the centre.
 * The two coaches are named once, over the lines they earned.
 */
export function EventsBoard({ series, final }: { series: PlayedSeries; final: boolean }) {
  const { home, away } = series;
  const { players, coaches } = eventsOf(series, final);
  return (
    <div className="series__board">
      {players.map((row) => (
        <EventRow key={row.kind.word} kind={row.kind} counts={[total(row.home), total(row.away)]} home={names(home.code, row.home)} away={names(away.code, row.away)} />
      ))}
      {coaches.length > 0 && (
        <div className="series__coaches">
          <Name person={home.coach} team={home.code} coach />
          <h2 className="series__label caps-label">{WORDS.coaches}</h2>
          <Name person={away.coach} team={away.code} coach />
        </div>
      )}
      {coaches.map((row) => (
        <EventRow key={row.kind.word} kind={row.kind} counts={[row.home.length, row.away.length]} home={row.home.length > 0 && gamesIn(row.home)} away={row.away.length > 0 && gamesIn(row.away)} />
      ))}
    </div>
  );
}
