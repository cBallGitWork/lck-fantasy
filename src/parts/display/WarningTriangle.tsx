import { cx } from "../util/cx";
import "./WarningTriangle.css";

/**
 * A player's warning (plate.md, Colour): the yellow triangle that stands with `Not starting`, the mark inside it dark.
 * The words beside it say it, so a screen reader skips it. `sign` is the size in the warning bar's box. An error's red
 * outline is `WarnMark`, not this.
 */
export function WarningTriangle({ size = "line", className }: { size?: "line" | "sign"; className?: string }) {
  return (
    <svg className={cx("warning-triangle", size === "sign" && "warning-triangle--sign", className)} viewBox="0 0 24 24" aria-hidden="true">
      <path className="warning-triangle__field" d="M12 3 22 20H2z" />
      <path d="M12 9v6M12 17v1.5" />
    </svg>
  );
}
