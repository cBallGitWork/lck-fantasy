import type { Go } from "../../paths";
import { cx } from "../util/cx";
import { useBackToOpener } from "../util/backToOpener";
import { BACK } from "../words";
import "./ArrowLink.css";
import "./BackKey.css";

/** `‹ Back` at the top left of a page the top bar doesn't hold: to the page that opened it, else to `behind` (Craig, 26 Dec 2026). */
export function BackKey({ behind, className }: { behind: Go; className?: string }) {
  const back = useBackToOpener(behind);
  return (
    <button type="button" className={cx("back-key arrow-link", className)} onClick={back}>
      ‹ {BACK}
    </button>
  );
}
