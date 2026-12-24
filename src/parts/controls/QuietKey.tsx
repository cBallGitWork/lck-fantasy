import { cx } from "../util/cx";
import "./QuietKey.css";

/** The marks a quiet key carries, in the drawing's own units: a plus adds, a cross takes out. */
const MARKS = { plus: "M8 2.5v11M2.5 8h11", cross: "M3.5 3.5l9 9M12.5 3.5l-9 9" } as const;

/**
 * The quiet key (approved/front-door/, What binds 7, 8 and 11): an ink plus or cross on the ground's tint between two
 * thin rules, 40 wide: `slot` beside a slot's price, `row` at the end of a list's row; 44 each way on a phone. With
 * `onClick` it is a key, said by its `label` (`Remove Zeus`); without, it is the mark alone, inside a part that is the
 * key itself, and a screen reader passes it.
 */
export function QuietKey({ mark, size = "row", label, onClick, className }: { mark: keyof typeof MARKS; size?: "slot" | "row"; label?: string; onClick?: () => void; className?: string }) {
  const drawn = (
    <svg className="quiet-key__mark" viewBox="0 0 16 16" aria-hidden="true">
      <path d={MARKS[mark]} />
    </svg>
  );
  const cls = cx("quiet-key", `quiet-key--${size}`, className);
  if (!onClick) {
    return (
      <span className={cls} aria-hidden="true">
        {drawn}
      </span>
    );
  }
  return (
    <button type="button" className={cls} aria-label={label} onClick={onClick}>
      {drawn}
    </button>
  );
}
