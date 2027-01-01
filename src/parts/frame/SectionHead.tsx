import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./SectionHead.css";
import "./Band.css";

/** A main-column section's head: its name in display capitals, then its note (plate.md, Frame). `noteClass` is a page's own class on the note, as one set at the row's end. `band` stands it on a band (plate.md, Parts), `card` the smaller one in a player's or a coach's card. `id` names its section by it. */
export function SectionHead({ note, band, id, className, noteClass, children }: { note?: ReactNode; band?: boolean | "card"; id?: string; className?: string; noteClass?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={cx("section-head display-face", band && "band", band === "card" && "band--card", className)}>
      {children}
      {note !== undefined && <small className={cx("section-head__note", noteClass)}>{note}</small>}
    </h2>
  );
}
