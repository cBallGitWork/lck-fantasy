import type { ReactNode } from "react";
import { Time } from "../display/Time";
import { cx } from "../util/cx";
import { DEADLINE } from "../words";
import { Backdrop } from "./Backdrop";
import "./DeadlineHead.css";

/** A countdown's figures from its words: `9h 45m` is 9 `h`, 45 `m`. */
const figuresOf = (countdown: string) => countdown.split(" ").flatMap((part) => (part ? [{ n: part.slice(0, -1), unit: part.slice(-1) }] : []));

/**
 * The head of a page that works to the week's deadline (approved/pick-team/, What binds 1 and 14; approved/transfers/,
 * What binds 19): the page's name and the week at the left, then what the page stands beside them; `Deadline` over
 * its time and the countdown at the right, on the region's backdrop. On a phone it is two short lines, the countdown
 * beside the name; `wide` keeps the countdown the width there, under the name, as Transfers' picture.
 */
export function DeadlineHead({
  title,
  week,
  local,
  countdown,
  wide = false,
  children,
}: {
  title: string;
  /** `Week 4`. */
  week: string;
  /** The deadline in the manager's own time: `Wed 7:45am`. */
  local: string;
  /** `9h 45m`; empty once the last deadline has passed. */
  countdown: string;
  wide?: boolean;
  /** What else stands on the name's line: a link on (`Price changes ›`). */
  children?: ReactNode;
}) {
  const figures = figuresOf(countdown);
  return (
    <header className={cx("deadline-head", wide && "deadline-head--wide")}>
      <h1 className="deadline-head__title">{title}</h1>
      <span className="deadline-head__week">
        {week}
        {children}
      </span>
      <div className="deadline-head__due">
        <Backdrop className="deadline-head__backdrop" />
        <p className="deadline-head__deadline">
          <span className="deadline-head__label">{DEADLINE}</span>{" "}
          <b>
            <Time local={local} sans />
          </b>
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
