import type { ReactNode } from "react";
import "./FootBar.css";

/**
 * The phone's foot bar (plate.md, The phone): a page's keys in one row, pinned to the window's foot, so they
 * are always under the thumb. Not drawn on the desk, where the same keys stand in the page. `label` names
 * the group for a screen reader.
 */
export function FootBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="foot-bar" role="group" aria-label={label}>
      {children}
    </div>
  );
}
