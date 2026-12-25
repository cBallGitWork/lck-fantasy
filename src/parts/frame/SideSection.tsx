import type { ReactNode } from "react";
import "./SectionHead.css";
import "./SideSection.css";

/** A titled section of the side column: a rule, its name in display capitals, its count or state at the right. */
export function SideSection({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="side-section">
      <h2 className="side-section__title">
        {title}
        {note !== undefined && <span className="side-section__note">{note}</span>}
      </h2>
      {children}
    </section>
  );
}
