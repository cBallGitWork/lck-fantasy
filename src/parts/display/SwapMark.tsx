import { cx } from "../util/cx";
import { AUTO_SUB_MARK, SWAP_MARK } from "../words";
import "./SwapMark.css";

/**
 * The swap mark (approved/pick-team/, What binds 5): two arrows in a small square of the frame's colour, on each
 * player the tapped one can swap with, said `Can swap` to a screen reader. The part that holds it places it with
 * `className`: on the frame's top right corner, or at a phone row's right end.
 */
export function SwapMark({ className }: { className?: string }) {
  return (
    <span className={cx("swap-mark", className)} role="img" aria-label={SWAP_MARK}>
      <SwapIcon />
    </span>
  );
}

/** An auto-sub's mark on Points or a manager's page (approved/points/, What binds 29): the same arrows, smaller, beside a slot's name or on a phone's shirt. */
export function AutoSubMark({ className }: { className?: string }) {
  return (
    <span className={cx("swap-mark swap-mark--sub", className)} role="img" aria-label={AUTO_SUB_MARK}>
      <SwapIcon />
    </span>
  );
}

/** The mark's two arrows alone, in the words' colour and at their size: before a key's word (the player card's `Swap with bench`). Unseen by a screen reader. */
export function SwapIcon() {
  return (
    <svg className="swap-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3" />
    </svg>
  );
}
