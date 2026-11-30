import { createContext, useContext, type ReactNode } from "react";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../fixtures/competition";
import { captainHint, cx, Hint } from "../parts";
import { MARK_NAME } from "./words";
import "./MarkBadge.css";

/** The Captain's C, the one mark (spec/04, The name). */
export type Mark = "C";

const DoubleCaptain = createContext(false);

/** Around a team whose week has Double Captain on: each C inside it hovers ×2, not ×1.5 (spec/12, Words). */
export function DoubleCaptainOn({ on, children }: { on: boolean; children: ReactNode }) {
  return <DoubleCaptain.Provider value={on}>{children}</DoubleCaptain.Provider>;
}

/**
 * C, round and filled, drawn one way everywhere, read by a screen reader as Captain, its hover
 * `Scores ×1.5 this week` from the competition's multiplier, Double Captain's inside `DoubleCaptainOn`
 * (spec/12, Words). `small` beside a name,
 * `tile` on a Rift tile, `card` on a lineup card, `dock` on the player's card under the Rift. The page places it with `className`.
 */
export function MarkBadge({
  mark,
  size = "small",
  fact,
  className,
}: {
  mark: Mark;
  size?: "small" | "tile" | "card" | "dock";
  /** Most captained's mark before its word (plate.md, A fact's mark): no hover, and unread, as the word names it. */
  fact?: boolean;
  className?: string;
}) {
  const doubleCaptain = useContext(DoubleCaptain);
  if (fact)
    return (
      <span className={cx("mark-badge", `mark-badge--${size}`, className)} aria-hidden="true">
        {mark}
      </span>
    );
  return (
    <Hint line={captainHint(doubleCaptain ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER)} className={cx("mark-badge-hint", className)}>
      <span className={cx("mark-badge", `mark-badge--${size}`)} role="img" aria-label={MARK_NAME[mark]}>
        {mark}
      </span>
    </Hint>
  );
}
