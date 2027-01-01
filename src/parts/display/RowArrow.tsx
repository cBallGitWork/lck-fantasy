import { cx } from "../util/cx";
import "./RowArrow.css";

const PATH = { right: "M6 3l5 5-5 5", down: "M3 6l5 5 5-5" };

/** The small arrow that ends a row on a phone: `right`, the row goes somewhere; `down`, it opens under itself. Its page shows it there. */
export const RowArrow = ({ way, className }: { way: keyof typeof PATH; className?: string }) => (
  <svg className={cx("row-arrow", className)} viewBox="0 0 16 16" aria-hidden="true">
    <path d={PATH[way]} />
  </svg>
);
