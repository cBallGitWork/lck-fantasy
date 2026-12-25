import type { ReactNode } from "react";
import { Time } from "../display/Time";
import { countdownFiguresIn } from "../text/time";
import { cx } from "../util/cx";
import { DEADLINE } from "../words";
import { Backdrop } from "./Backdrop";
import "./DeadlineHead.css";

/**
 * The head of a page that works to the week's deadline (approved/pick-team/, What binds 1 and 14; approved/transfers/,
 * What binds 19): the page's name and the week at the left, then what the page stands beside them; `Deadline` over
 * its time and the countdown at the right, on the region's backdrop. On a phone it is two short lines, the countdown
 * beside the name; `wide` keeps the countdown the width there, under the name, as Transfers' picture.
 */
export function DeadlineHead({
  title,
  week,
  label = DEADLINE,
  local,
  countdown,
  wide = false,
  views,
  children,
}: {
  title: string;
  /** `Week 4`; none where the page has no week to name. */
  week?: string;
  /** The word over the time: `Deadline`, or `Transfers open` between the splits; with no time, it stands on the backdrop alone (approved/between-splits/, What binds 2). */
  label?: string;
  /** The deadline in the manager's own time: `Wed 7:45am`. */
  local?: string;
  /** `9h 45m`; empty once the last deadline has passed. */
  countdown: string;
  wide?: boolean;
  /** The page's views (Pick Team's Rift view and Slots view), after the week; on a narrower window a row of their own. */
  views?: ReactNode;
  /** What else stands on the name's line: a link on (`Price changes ›`). */
  children?: ReactNode;
}) {
  const figures = countdownFiguresIn(countdown);
  return (
    <header className={cx("deadline-head", wide && "deadline-head--wide", views !== undefined && "deadline-head--views")}>
      <h1 className="deadline-head__title">{title}</h1>
      {(week !== undefined || children !== undefined) && (
        <span className="deadline-head__week">
          {week}
          {children}
        </span>
      )}
      {views !== undefined && <span className="deadline-head__views">{views}</span>}
      <div className="deadline-head__due">
        <Backdrop className="deadline-head__backdrop" />
        <p className="deadline-head__deadline">
          {local === undefined ? (
            <b className="deadline-head__over">{label}</b>
          ) : (
            <>
              <span className="deadline-head__label">{label}</span>{" "}
              <b>
                <Time local={local} sans />
              </b>
            </>
          )}
        </p>
        {countdown && (
          <p className={cx("deadline-head__count num", figures.length > 2 && "deadline-head__count--long")}>
            <span className="unseen">{countdown}</span>
            {figures.map(({ n, unit }) => (
              <span key={unit} aria-hidden="true">
                {n}
                <small>{unit}</small>
              </span>
            ))}
          </p>
        )}
      </div>
    </header>
  );
}
