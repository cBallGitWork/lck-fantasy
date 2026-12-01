import { cx, NONE } from "../../parts";
import { Board, Name } from "./Board";
import { eventRows, type EventName } from "./events";
import { LineMark } from "./LineMark";
import type { PlayedSeries } from "./types";
import { countOf, gameName } from "./words";

/** A side's names on an event: `Faker (2)` when over one game; a coach and his games, `kkOma Game 1 Game 2`; a dash when none. */
function EventSide({ names }: { names: EventName[] }) {
  if (names.length === 0) return <span className="quiet">{NONE}</span>;
  return names.map((one) =>
    "games" in one ? (
      <span key={one.person.id} className="series__ev-coach">
        <span>
          <Name person={one.person} coach />
        </span>
        {one.games.map((n) => (
          <span key={n}>{gameName(n)}</span>
        ))}
      </span>
    ) : (
      <span key={one.person.id}>
        <Name person={one.person} after={one.count > 1 ? ` ${countOf(one.count)}` : undefined} />
      </span>
    ),
  );
}

/** Events, the first tab: a row an event somebody earned, its mark over its word at the centre, each team's names facing it (1440.png). */
export function EventsBoard({ series, live }: { series: PlayedSeries; live: boolean }) {
  return (
    <Board home={series.home} away={series.away}>
      {eventRows(series, live).map((row) => (
        <div key={row.kind.word} className={cx("series__ev", row.ruled && "series__ev--ruled")}>
          <div className="series__ev-side series__ev-side--home">
            <EventSide names={row.home} />
          </div>
          <div className="series__ev-mid">
            <LineMark kind={row.kind.mark} square />
            {row.kind.word}
          </div>
          <div className="series__ev-side">
            <EventSide names={row.away} />
          </div>
        </div>
      ))}
    </Board>
  );
}
