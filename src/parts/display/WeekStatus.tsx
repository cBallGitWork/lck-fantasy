import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { GoWord } from "../controls/ArrowLink";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { HEADS } from "../words";
import "./WeekStatus.css";

/**
 * A week's points in one row (Home, Live, the profile): the total in the middle with its tags (`children`: its figure in
 * a `b`), Average at its left and Highest at its right. `highest` with a `go` is a link, its whole cell the tap; a figure
 * left undefined leaves its side empty. `className` is the page's own, for its height; `backdrop` stands under the row.
 */
export function WeekStatus({ average, highest, go, backdrop, className, children }: { average?: ReactNode; highest?: ReactNode; go?: Go; backdrop?: ReactNode; className: string; children: ReactNode }) {
  return (
    <div className={cx("week-status", className)}>
      {backdrop}
      <p className="week-status__side">
        {average !== undefined && (
          <>
            <span>{HEADS.average}</span> <b className="num">{average}</b>
          </>
        )}
      </p>
      <p className="week-status__total">{children}</p>
      {go && highest !== undefined ? (
        <GoLink className="week-status__side" go={go}>
          <GoWord>{HEADS.highest}</GoWord> <b className="num">{highest}</b>
        </GoLink>
      ) : (
        <p className="week-status__side">
          {highest !== undefined && (
            <>
              <span>{HEADS.highest}</span> <b className="num">{highest}</b>
            </>
          )}
        </p>
      )}
    </div>
  );
}
