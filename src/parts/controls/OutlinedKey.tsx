import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./OutlinedKey.css";

/**
 * Any action but the screen's main one: an outlined key (`Join a league`, `Copy link`). Disabled,
 * it is grey (`.key-off`), and the reason beside it. `ends`: a key that ends
 * something, in its confirm sheet, with a `--down` edge (`Delete league`; plate.md, Parts). `small`:
 * a key on a table's row (Leagues' `Remove`). `tight`: a key in a narrow box, its words near its edge
 * (Leagues' `Create a league` and `Join a league`, side by side). `tall`: 48 high beside a row of big figures, 44 on a
 * phone (the front door's Reset and Auto-fill).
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
}: {
  children: ReactNode;
  onClick?: () => void;
  /** The key's name for a screen reader where its words repeat down a list (`Accept Ella Wong`). */
  label?: string;
  /** Set when the action can't be taken, as the reason; empty where the page says it already. */
  disabledReason?: string;
  ends?: boolean;
  small?: boolean;
  tight?: boolean;
  tall?: boolean;
}) {
  const off = disabledReason !== undefined;
  const key = (
    <button
      type="button"
      className={cx("outlined-key key-outlined", ends && "outlined-key--ends", small && "outlined-key--small", tight && "outlined-key--tight", tall && "outlined-key--tall", off && "key-off")}
      disabled={off}
      onClick={onClick}
      aria-label={label}
    >
      {children}
    </button>
  );
  if (!off || disabledReason === "") return key;
  return (
    <span className="outlined-key__off">
      {key}
      <span className="outlined-key__reason">{disabledReason}</span>
    </span>
  );
}
