import { Fragment, type ReactNode } from "react";
import { cx } from "../util/cx";
import { NONE } from "../text/figures";
import { dayInRow } from "../text/time";
import { DIFFICULTY, DOT, VERSUS } from "../words";
import "./Opponents.css";

/** One of a team's series in a week: the other side, and where the page has them its day and what stands after it, a score or a time. */
export interface OpponentSeries {
  opponent: string;
  day?: string;
  /** `W 2–1`, `1–0` and `Live`, `8:00am`. */
  end?: ReactNode;
}

/**
 * Who a team plays in a week, written the one way in every row of players: a line a series, its day and date, `v` and the other side,
 * then how it ended once played, `Wed 20 v DK W 2–0`. A phone's row runs them on one line, a dot between.
 */
export function Opponents({ series, className }: { series: readonly OpponentSeries[]; className?: string }) {
  if (series.length === 0) return <span className={cx("opponents", className)}>{NONE}</span>;
  return (
    <span className={cx("opponents", className)}>
      {series.map(({ day, opponent, end }, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="opponents__dot">{DOT}</span>}
          <span className="opponents__series">
            <span className="opponents__day">{day && dayInRow(day)}</span>{" "}
            <span>
              {VERSUS} <b>{opponent}</b>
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
