import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { bestOfWords, pointsOf, type Score } from "../text/figures";
import { CARD_WORDS, VERSUS, weekNo } from "../words";
import { Crest } from "./Crest";
import { SeriesSquare } from "./ResultSquare";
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

/** A series played, his team's score first, with his points; `live` while it is. */
export interface StripPast extends StripSeries {
  score: Score;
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

/** A cell's first two lines: the week and day, then `v`, the other side's crest and its code. */
function WhenAndWho({ s }: { s: StripSeries }) {
  return (
    <>
      <span className="series-strip__day">
        W{weekNo(s.week)} · {s.day}
      </span>
      <span className="series-strip__versus">
        {VERSUS} <Crest team={s.opponent} size="crestCell" /> <b className="hover-line">{s.opponent}</b>
      </span>
    </>
  );
}

/**
 * A card's series strip (approved/player-card/, What binds 6): the last 3 with his points, a win's or a loss's square before them (`Live` while live), then the
 * next 3 with their length written out where it is known, two halves under their heads, each on a strip, with a heavy upright rule between. A cell is three
 * lines, the week and day, `v` with the other side's crest and code, then its figure, and opens its series; the next
 * series is heavy in full ink, the two after it quiet.
 */
export function SeriesStrip({ past, next }: { past: readonly StripPast[]; next: readonly StripNext[] }) {
  return (
    <div className="series-strip">
      <section className="series-strip__half">
        <h3 className="strip series-strip__head">{CARD_WORDS.last3}</h3>
        <div className="series-strip__cells">
          {past.map((s) => (
            <GoLink key={cellKey(s)} go={seriesGo(s.id)} className="series-strip__cell">
              <WhenAndWho s={s} />
              <span className="series-strip__figure">
                <SeriesSquare s={s.score} live={s.live} />
                <b className="num">{pointsOf(s.points)}</b> {CARD_WORDS.pts}
                {s.live && <LiveTag />}
              </span>
            </GoLink>
          ))}
        </div>
      </section>
      <section className="series-strip__half">
        <h3 className="strip series-strip__head">{CARD_WORDS.next3}</h3>
        <div className="series-strip__cells">
          {next.map((s, i) => (
            <GoLink key={cellKey(s)} go={seriesGo(s.id)} className={cx("series-strip__cell", i === 0 ? "series-strip__cell--first" : "series-strip__cell--later")}>
              <WhenAndWho s={s} />
              {s.bestOf !== undefined && <span className="series-strip__figure">{bestOfWords(s.bestOf)}</span>}
            </GoLink>
          ))}
        </div>
      </section>
    </div>
  );
}
