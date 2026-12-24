import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./SectionHead.css";

/** A main-column section's head: its name in display capitals, then its note (plate.md, Frame). */
export function SectionHead({ note, className, children }: { note?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <h2 className={cx("section-head", className)}>
      {children}
      {note !== undefined && <small className="section-head__note">{note}</small>}
    </h2>
  );
}
