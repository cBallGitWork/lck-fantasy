import type { ReactNode } from "react";
import "./FigureRow.css";

/** A ruled row with its label at the left and a big figure at the right (plate.md, Parts): Home's `Free transfers`. */
export function FigureRow({ label, figure }: { label: ReactNode; figure: ReactNode }) {
  return (
    <div className="figure-row">
      <span>{label}</span> <b className="figure-row__figure">{figure}</b>
    </div>
  );
}
