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
 * left undefined leaves its side empty. `className` is the page's own, for its height; each side
 * also takes `<className>-side` and the total `<className>-total`, for the page to size them. `backdrop` stands under the row.
 */
export function WeekStatus({ average, highest, go, backdrop, className, children }: { average?: ReactNode; highest?: ReactNode; go?: Go; backdrop?: ReactNode; className: string; children: ReactNode }) {
  const side = cx("week-status__side", `${className}-side`);
  return (
    <div className={cx("week-status", className)}>
      {backdrop}
      <p className={side}>
        {average !== undefined && (
          <>
            <span>{HEADS.average}</span> <b className="num">{average}</b>
          </>
        )}
      </p>
      <p className={cx("week-status__total", `${className}-total`)}>{children}</p>
      {go && highest !== undefined ? (
        <GoLink className={side} go={go}>
          <GoWord>{HEADS.highest}</GoWord> <b className="num">{highest}</b>
        </GoLink>
      ) : (
        <p className={side}>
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
