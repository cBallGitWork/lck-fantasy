import type { ReactNode } from "react";
import { measureVar, type MeasureKey } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./SaveBar.css";

/**
 * The save bar (approved/pick-team/, What binds 12; plate.md, Rules 28): pinned to the foot of the window, the count
 * of changes, the page's one filled key, then, set apart past a rule, the key that drops them (`No changes`,
 * `Save team`, `Reset`). `aside` where the page keeps a column at its right, that column's measure: the group ends
 * where the main column does, on a window wide enough for the two side by side; `waiting` stands at that column's
 * right end, what the key would confirm (approved/transfers/, What binds 4), and is not drawn in a narrow window. On a phone the foot is one row:
 * `over`, a row of the page's (the tapped player's), stands there in the bar's place, or over it with `stacked`.
 */
export function SaveBar({
  label,
  count,
  apart,
  aside,
  waiting,
  over,
  stacked = false,
  children,
}: {
  /** The group's name for a screen reader. */
  label: string;
  count: ReactNode;
  /** The key set apart at the far end: Reset. */
  apart?: ReactNode;
  /** The measure of the page's column at the right, beside which the group ends. */
  aside?: MeasureKey;
  /** What waits to be confirmed, at the bar's right end; the page says it another way in a window narrower than 1000. */
  waiting?: ReactNode;
  /** A phone's row in the bar's place; not drawn on the desk. */
  over?: ReactNode;
  /** On a phone the bar's own row stays, under `over`: there is something to save. */
  stacked?: boolean;
  /** The page's one filled key. */
  children: ReactNode;
}) {
  return (
    <div className={cx("save-bar", over !== undefined && stacked && "save-bar--stacked")}>
      {over !== undefined && <div className="save-bar__over">{over}</div>}
      <div className={cx("save-bar__row", over !== undefined && !stacked && "save-bar__row--yields")} role="group" aria-label={label}>
        <span className="save-bar__count">{count}</span>
        <span className="save-bar__key">{children}</span>
        {apart !== undefined && <span className="save-bar__apart">{apart}</span>}
        {aside && <span className="save-bar__aside" style={{ width: measureVar(aside) }}>{waiting}</span>}
      </div>
    </div>
  );
}
