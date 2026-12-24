import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { bestOf, pointsOf } from "../text/figures";
import { against } from "../words";
import { LiveTag } from "./Tag";
import "./SeriesStrip.css";

/** A series a card's strip shows: when, and against whom. */
interface StripSeries {
  /** The series' id: its cell opens the Series page (spec/12-pages.md:88). */
  id: string;
  week: number;
  day: string;
  opponent: string;
}

/** A series played, with his points; `live` while it is. */
export interface StripPast extends StripSeries {
  points: number;
  live?: boolean;
}

/** A series to come, with its length where it is known. */
export interface StripNext extends StripSeries {
  bestOf?: number;
}

/** The strip's cell key: a team plays once a day. */
const cellKey = (s: { week: number; day: string }) => `${s.week}-${s.day}`;

/** A card tab's rows less the series its strip already shows, so each series shows once. */
export function beyondStrip<R extends { week: number; day: string }>(rows: readonly R[], strip: readonly { week: number; day: string }[]): R[] {
  const shown = new Set(strip.map(cellKey));
  return rows.filter((r) => !shown.has(cellKey(r)));
}

/** A card's series strip: the last 3 with his points (`Live` while live), a 2px `--ink` rule, then the next 3, the first in `--ink`. Each cell opens its series. */
export function SeriesStrip({ past, next }: { past: readonly StripPast[]; next: readonly StripNext[] }) {
  return (
    <div className="series-strip">
      {past.map((s) => (
        <GoLink key={cellKey(s)} go={seriesGo(s.id)} className="series-strip__cell hover-line">
          <span className="series-strip__when quiet">
            W{s.week} · {s.day}
          </span>
          <b className="series-strip__points num">
            {pointsOf(s.points)}
            {s.live && <LiveTag />}
          </b>
          <span className="series-strip__when quiet">{against([s.opponent])}</span>
        </GoLink>
      ))}
      <span className="series-strip__now" />
      {next.map((s, i) => (
        <GoLink key={cellKey(s)} go={seriesGo(s.id)} className="series-strip__cell hover-line">
          <span className="series-strip__when quiet">
            W{s.week} · {s.day}
            {s.bestOf !== undefined && ` · ${bestOf(s.bestOf)}`}
          </span>
          <span className={cx("series-strip__next num", i === 0 && "series-strip__next--first")}>{against([s.opponent])}</span>
        </GoLink>
      ))}
    </div>
  );
}
