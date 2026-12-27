import { CAPTAIN_MULTIPLIER } from "../fixtures/week3";
import { captainHint, cx, Hint } from "../parts";
import { MARK_NAME } from "./words";
import "./MarkBadge.css";

/** The Captain's C, the one mark (spec/04, The name). */
export type Mark = "C";

/**
 * C, round and filled, beside a name, read by a screen reader as Captain, its hover `Scores ×1.5 this week` from
 * the competition's multiplier (spec/12, Words). The page places it with `className`. A tile's C is `CaptainMark`.
 */
export function MarkBadge({
  mark,
  fact,
  className,
}: {
  mark: Mark;
  /** Most captained's mark before its word (plate.md, A fact's mark): no hover, and unread, as the word names it. */
  fact?: boolean;
  className?: string;
}) {
  if (fact)
    return (
      <span className={cx("mark-badge", className)} aria-hidden="true">
        {mark}
      </span>
    );
  return (
    <Hint line={captainHint(CAPTAIN_MULTIPLIER)} className={cx("mark-badge-hint", className)}>
      <span className="mark-badge" role="img" aria-label={MARK_NAME[mark]}>
        {mark}
      </span>
    </Hint>
  );
}
