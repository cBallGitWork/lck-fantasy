import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./SaveBar.css";

/**
 * The save bar (approved/pick-team/, What binds 12; plate.md, Rules 28): pinned to the foot of the window, the count
 * of changes, the page's one filled key, then, set apart past a rule, the key that drops them (`No changes`,
 * `Save team`, `Reset`). `aside` where the page keeps a card's column at its right: the group ends where the main
 * column does. On a phone it is one row; `over` is a row of the page's that stands over it there (the tapped
 * player's), and `yields` leaves that row alone in the foot.
 */
export function SaveBar({
  label,
  count,
  apart,
  aside = false,
  over,
  yields = false,
  children,
}: {
  /** The group's name for a screen reader. */
  label: string;
  count: ReactNode;
  /** The key set apart at the far end: Reset. */
  apart?: ReactNode;
  aside?: boolean;
  /** A phone's row over the bar; not drawn on the desk. */
  over?: ReactNode;
  /** On a phone the bar's own row gives way to `over`. */
  yields?: boolean;
  /** The page's one filled key. */
  children: ReactNode;
}) {
  return (
    <div className={cx("save-bar", aside && "save-bar--aside")}>
      {over !== undefined && <div className="save-bar__over">{over}</div>}
      <div className={cx("save-bar__row", yields && "save-bar__row--yields")} role="group" aria-label={label}>
        <span className="save-bar__count">{count}</span>
        <span className="save-bar__key">{children}</span>
        {apart !== undefined && <span className="save-bar__apart">{apart}</span>}
      </div>
    </div>
  );
}
