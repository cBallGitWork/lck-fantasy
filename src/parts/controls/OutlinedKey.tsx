import type { MouseEvent, ReactNode } from "react";
import { cx } from "../util/cx";
import { useOffWhileOffline } from "../util/online";
import "./OutlinedKey.css";

/**
 * Any action but the screen's main one: an outlined key (`Join a league`, `Copy link`). Disabled,
 * it is grey (`.key-off`), and the reason beside it. `ends`: a key that ends
 * something, in its confirm sheet, with a `--down` edge (`Delete league`; plate.md, Parts). `small`:
 * a key on a table's row (Leagues' `Remove`). `tight`: a key in a narrow box, its words near its edge
 * (Leagues' `Create a league` and `Join a league`, side by side). `tall`: 48 high beside a row of big figures, 44 on a
 * phone (the front door's Reset and Auto-fill). `quiet`: the new look's quiet key, on
 * the quiet tint with a thin rule over and under it and no edge at its sides, 44 high on a phone (the player card's
 * `Sell`, a full card's `Close`). `low`: a key in a head, 34 high on the desk (Compare's `Change`).
 */
export function OutlinedKey({
  children,
  onClick,
  label,
  disabledReason,
  ends = false,
  small = false,
  tight = false,
  tall = false,
  quiet = false,
  low = false,
  sends,
  expanded,
  autoFocus,
  className,
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent) => void;
  /** The key's name for a screen reader where its words repeat down a list (`Accept Ella Wong`). */
  label?: string;
  /** Set when the action can't be taken, as the reason; empty where the page says it already. */
  disabledReason?: string;
  ends?: boolean;
  small?: boolean;
  tight?: boolean;
  tall?: boolean;
  quiet?: boolean;
  low?: boolean;
  /** Sends a change (`Undo`, `Leave league`): off while the connection is down, as MainAction's, so nothing queues to land later (spec/12). */
  sends?: boolean;
  /** A key that opens and shuts what is under it: whether it is open. */
  expanded?: boolean;
  /** Takes focus as it is drawn: the key a closed search gives focus back to. */
  autoFocus?: boolean;
  /** The page's own class, where a row sets the key's size (Following's rows). */
  className?: string;
}) {
  const off = useOffWhileOffline(disabledReason, sends);
  const key = (
    <button
      type="button"
      className={cx("outlined-key key-outlined", ends && "outlined-key--ends", small && "outlined-key--small", tight && "outlined-key--tight", tall && "outlined-key--tall", quiet && "outlined-key--quiet quiet-box", low && "outlined-key--low", off && "key-off", className)}
      disabled={off}
      autoFocus={autoFocus}
      onClick={onClick}
      aria-label={label}
      aria-expanded={expanded}
    >
      {children}
    </button>
  );
  if (!off || !disabledReason) return key;
  return (
    <span className="outlined-key__off">
      {key}
      <span className="outlined-key__reason">{disabledReason}</span>
    </span>
  );
}
