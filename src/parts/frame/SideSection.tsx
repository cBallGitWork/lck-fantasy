import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./SectionHead.css";
import "./SideSection.css";
import "./Band.css";

/** A titled section of the side column: a rule, its name in display capitals, its count or state at the right; `band` stands the head on a band in place of the rule (plate.md, Parts). */
export function SideSection({ title, note, band, children }: { title: string; note?: ReactNode; band?: boolean; children: ReactNode }) {
  return (
    <section className={cx("side-section", band && "side-section--band")}>
      <h2 className={cx("side-section__title display-face", band && "band")}>
        {title}
        {note !== undefined && <span className="side-section__note">{note}</span>}
      </h2>
      {children}
    </section>
  );
}
