import type { ReactNode } from "react";
import { Crest, cx, dayInRow, orNone, pct, perGame, pointsOf, SeriesSquare, signed, VERSUS } from "../../parts";
import { Figure } from "./Figure";
import type { ComparePlayer, NextSeries, PastSeries } from "./fixtures";
import { weekShort, WORDS } from "./words";
import "./compare.css";

/** A row of one figure a side, its name on the spine between them. */
function Row({ label, left, right }: { label: string; left: ReactNode; right: ReactNode }) {
  return (
    <div role="row" className="compare__row compare__row--one">
      <span role="cell" className="compare__one compare__one--left">
        {left}
      </span>
      <span role="rowheader" className="compare__label">
        {label}
      </span>
      <span role="cell" className="compare__one compare__one--right">
        {right}
      </span>
    </div>
  );
}

type TrioSeries = readonly (NextSeries & Partial<PastSeries>)[];

/** Three series, oldest first: week and date, where it has been played his side's win or loss and his points, then `v` with the other side's crest and code. */
function Trio({ series, next }: { series: TrioSeries; next?: boolean }) {
  return (
    <span role="cell" className="compare__trio">
      {series.map((s, i) => (
        <span key={s.week + s.day + s.opponent} className={cx("compare__series", next && (i === 0 ? "compare__series--first" : "compare__series--later"))}>
          <span className="compare__when">
            <span>{weekShort(s.week)}</span> <span>{dayInRow(s.day)}</span>
          </span>{" "}
          {s.points !== undefined && (
            <b className="compare__series-points num">
              {s.score && <SeriesSquare s={s.score} live={s.live} phoneSmall />}
              {pointsOf(s.points)}
            </b>
          )}{" "}
          <span className="compare__versus">
            {VERSUS}{" "}
            <span className="compare__crest">
              <Crest team={s.opponent} size="crestCell" />
            </span>{" "}
            <span>{s.opponent}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/** The last 3 or the next 3 series, three a side about the label; no row where neither side has any. */
function SeriesRow({ label, left, right, next }: { label: string; left: TrioSeries; right: TrioSeries; next?: boolean }) {
  if (left.length === 0 && right.length === 0) return null;
  return (
    <div role="row" className="compare__row compare__row--series">
      <Trio next={next} series={left} />
      <span role="rowheader" className="compare__label">
        {label}
      </span>
      <Trio next={next} series={right} />
    </div>
  );
}

/**
 * The board (docs/design/approved/compare/, What binds 4 to 8) of two players, or two coaches, about a centre spine:
 * Owned, Last 3 and Next 3, the Scoring band, then each scoring line's total, per game and points, mirrored so the points sit by the
 * line's name. Only line points are marked; there is no overall verdict.
 */
export function HeadToHead({ left, right }: { left: ComparePlayer; right: ComparePlayer }) {
  return (
    <div className="compare__board">
      <div role="table" aria-label={WORDS.now}>
        <Row label={WORDS.owned} left={orNone(left.ownedPct, pct)} right={orNone(right.ownedPct, pct)} />
        <SeriesRow label={WORDS.last3} left={left.last3} right={right.last3} />
        <SeriesRow next label={WORDS.next3} left={left.next3} right={right.next3} />
      </div>
      <div role="table" aria-label={WORDS.season}>
        <div role="row" className="compare__row compare__row--head">
          <span role="columnheader">{WORDS.total}</span>
          <span role="columnheader">{WORDS.perGame}</span>
          <span role="columnheader" className="compare__pts-head">
            {WORDS.pts}
          </span>
          <span role="columnheader" className="compare__label">
            {WORDS.scoring}
          </span>
          <span role="columnheader" className="compare__pts-head">
            {WORDS.pts}
          </span>
          <span role="columnheader">{WORDS.perGame}</span>
          <span role="columnheader">{WORDS.total}</span>
        </div>
        {left.lines.map((line, i) => {
          const other = right.lines[i];
          if (!other || other.line !== line.line) throw new Error(`Compare: ${right.name} has no ${line.line} line`);
          const points = [line.points, other.points] as const;
          return (
            <div role="row" key={line.line} className="compare__row compare__row--line">
              <span role="cell">{line.total}</span>
              <span role="cell">{line.series ? "" : perGame(line.total, left.games)}</span>
              <b role="cell" className="compare__pts">
                <Figure of="left" pair={points} write={signed} />
              </b>
              <span role="rowheader" className="compare__label">
                {line.line}
              </span>
              <b role="cell" className="compare__pts">
                <Figure of="right" pair={points} write={signed} />
              </b>
              <span role="cell">{other.series ? "" : perGame(other.total, right.games)}</span>
              <span role="cell">{other.total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
