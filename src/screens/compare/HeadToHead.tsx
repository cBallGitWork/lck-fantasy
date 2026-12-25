import type { ReactNode } from "react";
import { Crest, cx, oneDecimal, orNone, pct, perGame, pointsOf, signed, teamColour, VERSUS } from "../../parts";
import { Figure } from "./Figure";
import type { ComparePlayer, NextSeries } from "./fixtures";
import { seriesWhen, WORDS } from "./words";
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

/** Three series, oldest first: week and day, his points where it has been played, then `v` with the other side's crest and code. */
function Trio({ series, next, colour }: { series: readonly (NextSeries & { points?: number })[]; next?: boolean; colour?: string }) {
  return (
    <span role="cell" className="compare__trio">
      {colour && <i className="compare__flag" style={{ background: colour }} />}
      {series.map((s, i) => (
        <span key={s.week + s.day + s.opponent} className={cx("compare__series", next && (i === 0 ? "compare__series--first" : "compare__series--later"))}>
          <span className="compare__when">{seriesWhen(s.week, s.day)}</span>{" "}
          {s.points !== undefined && <b className="compare__series-points num">{pointsOf(s.points)}</b>}{" "}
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

/** The last 3 or the next 3 series, three a side about the label. */
function SeriesRow({ label, children }: { label: string; children: [ReactNode, ReactNode] }) {
  return (
    <div role="row" className="compare__row compare__row--series">
      {children[0]}
      <span role="rowheader" className="compare__label">
        {label}
      </span>
      {children[1]}
    </div>
  );
}

/**
 * The board (docs/design/approved/compare/, What binds 4 to 8) of two players, or two coaches, about a centre spine:
 * Form, Owned, Last 3 and Next 3, a band of the two teams' colours, then each scoring line's total, per game and points,
 * mirrored so the points sit by the line's name. Only Form and line points are marked; there is no overall verdict.
 */
export function HeadToHead({ left, right }: { left: ComparePlayer; right: ComparePlayer }) {
  const form = [left.form, right.form] as const;
  const colours = [teamColour(left.team), teamColour(right.team)] as const;
  return (
    <div className="compare__board">
      <div role="table" aria-label={WORDS.now}>
        <Row label={WORDS.form} left={<Figure of="left" pair={form} write={oneDecimal} />} right={<Figure of="right" pair={form} write={oneDecimal} />} />
        <Row label={WORDS.owned} left={orNone(left.ownedPct, pct)} right={orNone(right.ownedPct, pct)} />
        <SeriesRow label={WORDS.last3}>
          <Trio series={left.last3} colour={colours[0]} />
          <Trio series={right.last3} colour={colours[1]} />
        </SeriesRow>
        <SeriesRow label={WORDS.next3}>
          <Trio next series={left.next3} />
          <Trio next series={right.next3} />
        </SeriesRow>
      </div>
      <div className="compare__band" aria-hidden="true">
        <i style={{ background: colours[0] }} />
        <i style={{ background: colours[1] }} />
      </div>
      <div role="table" aria-label={WORDS.season}>
        <div role="row" className="compare__row compare__row--head">
          <span role="columnheader">{WORDS.total}</span>
          <span role="columnheader">{WORDS.perGame}</span>
          <span role="columnheader" className="compare__pts-head">
            {WORDS.pts}
          </span>
          <span role="columnheader" className="compare__label" />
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
