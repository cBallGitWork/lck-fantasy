import { PRODUCT } from "../../paths";
import { cx } from "../util/cx";
import "./Logo.css";

/** The drawing, never retyped or restyled (docs/design/approved/logo/logo.svg): the F is the Rift's top lane and mid lane, and the same cut runs through both l's. */
const DRAWN =
  "M0 2H76V6L56 26H26V78H0Z M33 68V50L49 34H74V38L44 68Z M82 16L98 0H108V78H82Z M152 18.7C175.6 18.7 190 31.2 190 49.3C190 67.3 175.6 79.8 152 79.8C128.4 79.8 114 67.3 114 49.3C114 31.2 128.4 18.7 152 18.7ZM152 37.2C161.2 37.2 164.4 42.9 164.4 49.3C164.4 55.6 161.2 61.3 152 61.3C142.8 61.3 139.6 55.6 139.6 49.3C139.6 42.9 142.8 37.2 152 37.2Z M196 0H222V62L206 78H196Z";

/** Flol's logo in the page's ink (24 high, 17 on a phone); a reader hears the name. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("logo", className)}>
      <svg className="logo__drawn" viewBox="0 0 222 80" aria-hidden="true">
        <path fillRule="evenodd" d={DRAWN} />
      </svg>
      <span className="unseen">{PRODUCT}</span>
    </span>
  );
}
