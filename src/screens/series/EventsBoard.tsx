import { cx, NONE } from "../../parts";
import { Name } from "./Board";
import { eventRows, type EventName } from "./events";
import { LineMark } from "./LineMark";
import type { PlayedSeries } from "./types";
import { countOf, gameName } from "./words";

/** A side that didn't earn it: a dash by the spine. */
const None = () => <span className="series__none">{NONE}</span>;

/** A side's names on an event: `Faker (2)` when over one; a coach and his games, `kkOma Game 1 Game 2`; a dash when none. */
function EventSide({ team, names }: { team: string; names: EventName[] }) {
  if (names.length === 0) return <None />;
  return names.map((one) =>
    "games" in one ? (
      <span key={one.person.id} className="series__e1 series__e1--coach">
        <Name person={one.person} team={team} role={one.role} coach />
        <span className="series__ev-games">
          {one.games.map((n) => (
            <span key={n}>{gameName(n)}</span>
          ))}
        </span>
      </span>
    ) : (
      <span key={one.person.id} className="series__e1">
        <Name person={one.person} team={team} role={one.role} />
        {one.count > 1 && <span className="series__ev-count num">{countOf(one.count)}</span>}
      </span>
    ),
  );
}

/**
 * Events, the first tab (What binds 7 and 8): a row an event somebody earned, its mark on the quiet tile with its name
 * beside it in the spine. The left team's names start at the page's left edge, the right team's by the spine; a rule
 * sits over the coach's lines.
 */
export function EventsBoard({ series, live }: { series: PlayedSeries; live: boolean }) {
  return (
    <div className="series__board">
      {eventRows(series, live).map((row) => (
        <div key={row.kind.word} className={cx("series__ev", row.ruled && "series__ev--ruled")}>
          <div className="series__ev-side series__ev-side--home">
            <EventSide team={series.home.code} names={row.home} />
          </div>
          <div className="series__ev-mid">
            <LineMark kind={row.kind.mark} square />
            <span>{row.kind.word}</span>
          </div>
          <div className="series__ev-side series__ev-side--away">
            <EventSide team={series.away.code} names={row.away} />
          </div>
        </div>
      ))}
    </div>
  );
}
