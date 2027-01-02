import { Fragment, type ReactNode } from "react";
import { cx } from "../util/cx";
import { NONE } from "../text/figures";
import { dayInRow } from "../text/time";
import { DIFFICULTY, DOT, VERSUS } from "../words";
import { Crest } from "./Crest";
import "./Opponents.css";

/** One of a team's series in a week: the other side, and where the page has them its day and what stands after it, a score or a time. */
export interface OpponentSeries {
  opponent: string;
  day?: string;
  /** `W 2–1`, `1–0` and `Live`, `8:00am`. */
  end?: ReactNode;
}

/**
 * Who a team plays in a week, written the one way in every row of players: a line a series, its date, `v` and the other side,
 * then how it ended once played, `20/01 v DK W 2–0`. A phone's row runs them on one line, a dot between.
 * `phoneLine` runs them so on a phone by itself, for a row that has nothing of its own to say about it.
 * `crests` puts the other side's crest by its code, as the lineup's slots do. `spread` sets them side by side, one at each end of a wide row, a size up, one over the other where both don't fit.
 */
export function Opponents({ series, crests, spread, phoneLine, className }: { series: readonly OpponentSeries[]; crests?: boolean; spread?: boolean; phoneLine?: boolean; className?: string }) {
  if (series.length === 0) return <span className={cx("opponents", className)}>{NONE}</span>;
  return (
    <span className={cx("opponents", crests && "opponents--crests", spread && "opponents--spread", phoneLine && "opponents--phone-line", className)}>
      {series.map(({ day, opponent, end }, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="opponents__dot">{DOT}</span>}
          <span className="opponents__series">
            <span className="opponents__day">{day && dayInRow(day)}</span>{" "}
            <span className="opponents__side">
              {VERSUS} {crests && <Crest team={opponent} size="crestCell" />}
              <b>{opponent}</b>
            </span>
            {end !== undefined && <span className="opponents__end"> {end}</span>}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** How hard an opponent is, 1 (easy) to 5 (hard) (spec/12, Fixture difficulty): the number, on a fill that grows with it, so an easy run reads as bare. */
export const Difficulty = ({ rating }: { rating: number }) => <span className={cx("difficulty num", `difficulty--${rating}`)} role="img" aria-label={`${DIFFICULTY} ${rating}`}>{rating}</span>;

/** One week's opponents, one under the other, each with how hard he is: a week's column where the next three stand side by side. */
export const RatedWeek = ({ series, ratings }: { series: readonly OpponentSeries[]; ratings: Readonly<Record<string, number>> }) => (
  <span className="rated-week">
    {series.length === 0 && NONE}
    {series.map(({ opponent }, i) => (
      <span key={i} className="rated-week__one">
        <b>{opponent}</b>
        {ratings[opponent] !== undefined && <Difficulty rating={ratings[opponent]} />}
      </span>
    ))}
  </span>
);
