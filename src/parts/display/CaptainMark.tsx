import { cx } from "../util/cx";
import { CAPTAIN_MARK } from "../words";
import "./CaptainMark.css";

/**
 * The Captain's C, round and gold, the one round thing in the look (plate.md, Parts), said `Captain` to a screen
 * reader. `tile` on a starter's shirt tile, ringed in the keyline; `fact` before Most captained's word; `series`
 * beside a role's icon in the week's series. `unread` where words beside it already say Captain. The part that holds
 * it places it with `className`.
 */
export function CaptainMark({ size, unread = false, className }: { size: "tile" | "fact" | "series"; unread?: boolean; className?: string }) {
  const said = unread ? { "aria-hidden": true } : { role: "img", "aria-label": CAPTAIN_MARK.name };
  return (
    <span className={cx("captain-mark", `captain-mark--${size}`, className)} {...said}>
      {CAPTAIN_MARK.letter}
    </span>
  );
}
