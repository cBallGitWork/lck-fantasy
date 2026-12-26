import type { ReactNode } from "react";
import { SectionHead } from "../frame/SectionHead";
import { cx } from "../util/cx";
import { HEADS } from "../words";
import "./SlotRow.css";

/** The week's lineup, the same on every page (approved/home/, What binds 3): its name on a band, then the seven in one row of equal columns; rows on a phone. `after` stands by its name (a tag); `close` is for a row with less than the page's width. */
export function SlotRow({ title, after, close, className, children }: { title: string; after?: ReactNode; close?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={cx("slot-row", close && "slot-row--close", className)} aria-label={title}>
      <SectionHead band>
        {title}
        {after}
      </SectionHead>
      <div className="slot-row__slots">{children}</div>
    </section>
  );
}

/** The bench under it: one strip, its name, then its players side by side; on a phone its name is on a band over their rows. */
export function BenchStrip({ close, children }: { close?: boolean; children: ReactNode }) {
  return (
    <section className={cx("slot-bench", close && "slot-bench--close")} aria-label={HEADS.bench}>
      <h2 className="slot-bench__name">{HEADS.bench}</h2>
      <div className="slot-bench__rows">{children}</div>
    </section>
  );
}
