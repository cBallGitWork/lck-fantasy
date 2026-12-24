import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { bestOf, bestOfWords, pointsOf } from "../text/figures";
import { against, CARD_WORDS, VERSUS } from "../words";
import { Crest } from "./Crest";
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

/** A series to come, with its length. */
export interface StripNext extends StripSeries {
  bestOf: number;
}

/** The strip's cell key: a team plays once a day. */
const cellKey = (s: { week: number; day: string }) => `${s.week}-${s.day}`;

/** A card tab's rows less the series its strip already shows, so each series shows once. */
export function beyondStrip<R extends { week: number; day: string }>(rows: readonly R[], strip: readonly { week: number; day: string }[]): R[] {
  const shown = new Set(strip.map(cellKey));
  return rows.filter((r) => !shown.has(cellKey(r)));
}

/** The heads over the strip's two halves: `Last 3 series`, `Next 3 series`. */
interface StripHeads {
  past: string;
  next: string;
}

/**
 * A card's series strip: the last 3 with his points (`Live` while live), a 2px `--ink` rule, then the next 3, the first in `--ink`. Each cell opens its series.
 * With `heads` it is the new look's (approved/player-card/, What binds 6): two halves under their heads, a heavy
 * upright rule between them; a cell three lines, the week and day, `v` with the other side's crest and code, then his
 * points or the series' length written out; the next series heavy in full ink, the two after it quiet.
 */
export function SeriesStrip({ past, next, heads }: { past: readonly StripPast[]; next: readonly StripNext[]; heads?: StripHeads }) {
  if (heads) return <StripHalves past={past} next={next} heads={heads} />;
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
            W{s.week} · {s.day} · {bestOf(s.bestOf)}
          </span>
          <span className={cx("series-strip__next num", i === 0 && "series-strip__next--first")}>{against([s.opponent])}</span>
        </GoLink>
      ))}
    </div>
  );
}

/** A cell's first two lines: the week and day, then `v`, the other side's crest and its code. */
function WhenAndWho({ s }: { s: StripSeries }) {
  return (
    <>
      <span className="series-strip__day">
        W{s.week} · {s.day}
      </span>
      <span className="series-strip__versus">
        {VERSUS} <Crest team={s.opponent} size="crestCell" /> <b className="hover-line">{s.opponent}</b>
      </span>
    </>
  );
}

/** The new look's strip: the last series under their head, then the next under theirs. */
function StripHalves({ past, next, heads }: { past: readonly StripPast[]; next: readonly StripNext[]; heads: StripHeads }) {
  return (
    <div className="series-strip series-strip--halves">
      <section className="series-strip__half">
        <h3 className="series-strip__head">{heads.past}</h3>
        <div className="series-strip__cells">
          {past.map((s) => (
            <GoLink key={cellKey(s)} go={seriesGo(s.id)} className="series-strip__cell">
              <WhenAndWho s={s} />
              <span className="series-strip__figure">
                <b className="num">{pointsOf(s.points)}</b> {CARD_WORDS.pts}
                {s.live && <LiveTag />}
              </span>
            </GoLink>
          ))}
        </div>
      </section>
      <section className="series-strip__half">
        <h3 className="series-strip__head">{heads.next}</h3>
        <div className="series-strip__cells">
          {next.map((s, i) => (
            <GoLink key={cellKey(s)} go={seriesGo(s.id)} className={cx("series-strip__cell", i === 0 ? "series-strip__cell--first" : "series-strip__cell--later")}>
              <WhenAndWho s={s} />
              <span className="series-strip__figure">{bestOfWords(s.bestOf)}</span>
            </GoLink>
          ))}
        </div>
      </section>
    </div>
  );
}
