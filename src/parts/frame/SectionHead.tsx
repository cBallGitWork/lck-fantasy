import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./SectionHead.css";

/** A main-column section's head: its name in display capitals, then its note (plate.md, Frame). `noteClass` is a page's own class on the note, as one set at the row's end. */
export function SectionHead({ note, className, noteClass, children }: { note?: ReactNode; className?: string; noteClass?: string; children: ReactNode }) {
  return (
    <h2 className={cx("section-head", className)}>
      {children}
      {note !== undefined && <small className={cx("section-head__note", noteClass)}>{note}</small>}
    </h2>
  );
}
