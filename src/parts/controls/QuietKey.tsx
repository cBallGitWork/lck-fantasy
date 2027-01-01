import type { MouseEvent } from "react";
import { cx } from "../util/cx";
import "./QuietKey.css";

/** The marks a quiet key carries, in the drawing's own units: a plus adds, a cross takes out, an arrow back undoes a sale. */
const MARKS = { plus: "M8 2.5v11M2.5 8h11", cross: "M3.5 3.5l9 9M12.5 3.5l-9 9", back: "M3 3v4h4M3.6 6.6a5 5 0 1 1 .2 4.6" } as const;

export type QuietMarkName = keyof typeof MARKS;

/** A quiet key's mark alone, for a key that has its word beside it (`Put back`); a screen reader passes it. */
export const QuietMark = ({ mark }: { mark: QuietMarkName }) => (
  <svg className="quiet-key__mark" viewBox="0 0 16 16" aria-hidden="true">
    <path d={MARKS[mark]} />
  </svg>
);

/**
 * The quiet key (approved/front-door/, What binds 7, 8 and 11; approved/transfers/, What binds 2, 3 and 15): an ink
 * plus, cross or `↺` on the ground's tint between two thin rules, 40 wide: `slot` beside a slot's price, `row` at the
 * end of a list's row; 44 each way on a phone. With `onClick` it is a key, said by its `label` (`Remove Zeus`), and a
 * press on it is its own, never the slot's it stands in (Esc goes on, to close what the slot stands in); without, it is the mark alone, inside a part that is the key
 * itself, and a screen reader passes it.
 */
export function QuietKey({ mark, size = "row", label, onClick, className }: { mark: QuietMarkName; size?: "slot" | "row"; label?: string; onClick?: (e: MouseEvent) => void; className?: string }) {
  const cls = cx("quiet-key quiet-box", `quiet-key--${size}`, className);
  if (!onClick) {
    return (
      <span className={cls} aria-hidden="true">
        <QuietMark mark={mark} />
      </span>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
    >
      <QuietMark mark={mark} />
    </button>
  );
}
