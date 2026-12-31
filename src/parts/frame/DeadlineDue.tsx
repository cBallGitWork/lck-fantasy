import type { ReactNode } from "react";
import { CountdownFigures } from "../display/CountdownFigures";
import { Time } from "../display/Time";
import { cx } from "../util/cx";
import { DEADLINE } from "../words";
import "./DeadlineDue.css";

/**
 * The right of a page's head: `Deadline` over its day and time, then the countdown, the head's figure. `children` is the
 * backdrop, where the page stands it in the same box; `className` is the page's own, which places the box and steps its
 * figures down on a phone.
 */
export function DeadlineDue({ label = DEADLINE, local, countdown, className, children }: {
  /** The word over the time; with no time, it stands alone. */
  label?: string;
  /** The deadline in the manager's own time: `Wed 7:45am`. */
  local?: string;
  /** `9h 45m`; empty where there is none to show. */
  countdown: string;
  className: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx("deadline-due", className)}>
      {children}
      <p className="deadline-due__when">
        {local === undefined ? (
          <b className="deadline-due__over">{label}</b>
        ) : (
          <>
            <span className="deadline-due__label caps-label">{label}</span>{" "}
            <b>
              <Time local={local} sans />
            </b>
          </>
        )}
      </p>
      <CountdownFigures words={countdown} className="deadline-due__count" />
    </div>
  );
}
