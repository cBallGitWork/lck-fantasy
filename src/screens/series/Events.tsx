import { cx, GoLink, LineMark, MeDot, type LineKind } from "../../parts";
import { cardGo } from "../../paths";
import { dash, NameLink } from "./TeamGrid";
import { eventsOf, type CoachEarner, type Earner } from "./eventRows";
import type { CoachEvent, PlayedSeries, PlayerEvent } from "./types";
import { EVENT_WORD, gameName, timesEarned } from "./words";

/** Quadras and pentas share one mark (approved/series/, Marks). */
const markOf = (event: PlayerEvent | CoachEvent): LineKind => (event === "quadra" || event === "penta" ? "multi" : event);

function Earners({ earners }: { earners: Earner[] }) {
  if (!earners.length) return dash;
  return (
    <>
      {earners.map(({ person, count }) => (
        <span key={person.id} className="series__earner">
          <GoLink go={cardGo(person.id, false)}>
            <b>{person.name}</b>
            {count > 1 && ` ${timesEarned(count)}`}
          </GoLink>
          {person.mine && <MeDot />}
        </span>
      ))}
    </>
  );
}

function CoachEarnerLine({ earner }: { earner: CoachEarner | null }) {
  if (!earner) return dash;
  return (
    <>
      <span className="series__earner">
        <NameLink person={earner.person} coach />
      </span>
      {earner.games.map((n) => (
        <span key={n}>{gameName(n)}</span>
      ))}
    </>
  );
}

/** Events: a row a line somebody earned, its mark over its word in the centre, each team's names facing it; the coach's lines under a rule. */
export function Events({ series, live }: { series: PlayedSeries; live: boolean }) {
  const rows = eventsOf(series, live);
  const firstCoach = rows.findIndex((row) => row.kind === "coach");
  return (
    <div className="series__events">
      {rows.map((row, i) => (
        <div key={row.event} className={cx("series__event", i > 0 && i === firstCoach && "series__event--rule")}>
          <div className="series__event-side series__event-side--home">{row.kind === "player" ? <Earners earners={row.home} /> : <CoachEarnerLine earner={row.home} />}</div>
          <div className="series__event-mark">
            <LineMark kind={markOf(row.event)} square />
            {EVENT_WORD[row.event]}
          </div>
          <div className="series__event-side">{row.kind === "player" ? <Earners earners={row.away} /> : <CoachEarnerLine earner={row.away} />}</div>
        </div>
      ))}
    </div>
  );
}

