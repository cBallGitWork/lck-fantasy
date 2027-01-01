import type { ReactNode } from "react";
import { measureVar, type MeasureKey } from "../../theme/tokens";
import { Warning } from "../display/Warning";
import { cx } from "../util/cx";
import "./SaveBar.css";

/**
 * The save bar (approved/pick-team/, What binds 12; plate.md, Rules 28): pinned to the foot of the window, the count
 * of changes, the page's one filled key, then, set apart past a rule, the key that drops them (`No changes`,
 * `Save team`, `Reset`). `aside` where the page keeps a column at its right, that column's measure: the group ends
 * where the main column does, on a window wide enough for the two side by side. On a phone the foot is one row:
 * `over`, a row of the page's (the tapped player's), stands there in the bar's place, or over it with `stacked`.
 *
 * Transfers' (approved/transfers/, What binds 6) lists what is not confirmed: `waiting` beside a narrower key, or as
 * `tray`, a band over the row, where the row has no room for it. `refused` is why the last save didn't go through, in
 * yellow over the row.
 */
export function SaveBar({
  label,
  count,
  apart,
  aside,
  waiting,
  tray,
  refused,
  over,
  stacked = false,
  children,
}: {
  /** The group's name for a screen reader. */
  label: string;
  /** The count of changes, or why the key is off; nothing where the bar lists them. */
  count?: ReactNode;
  /** The key set apart at the far end: Reset. */
  apart?: ReactNode;
  /** The measure of the page's column at the right, beside which the group ends. */
  aside?: MeasureKey;
  /** What is not confirmed yet, between the key and the one set apart. */
  waiting?: ReactNode;
  /** The same on a band over the row. */
  tray?: ReactNode;
  /** Why the server refused the last save, until something changes (Pick Team). */
  refused?: string;
  /** A phone's row in the bar's place; not drawn on the desk. */
  over?: ReactNode;
  /** On a phone the bar's own row stays, under `over`: there is something to save. */
  stacked?: boolean;
  /** The page's one filled key. */
  children?: ReactNode;
}) {
  const yields = over !== undefined && !stacked && "save-bar__row--yields";
  return (
    <div className={cx("save-bar", over !== undefined && stacked && "save-bar--stacked", (waiting !== undefined || tray !== undefined) && "save-bar--lists")}>
      {over !== undefined && <div className="save-bar__over">{over}</div>}
      {tray !== undefined && <div className={cx("save-bar__tray on-band", yields)}>{tray}</div>}
      {refused !== undefined && <Warning className="save-bar__refused">{refused}</Warning>}
      <div className={cx("save-bar__row", yields)} role="group" aria-label={label}>
        <span className="save-bar__count">{count}</span>
        {children !== undefined && <span className="save-bar__key">{children}</span>}
        {waiting !== undefined && <div className="save-bar__waiting">{waiting}</div>}
        {apart !== undefined && <span className="save-bar__apart">{apart}</span>}
        {aside && <span className="save-bar__aside" style={{ width: measureVar(aside) }} />}
      </div>
    </div>
  );
}
