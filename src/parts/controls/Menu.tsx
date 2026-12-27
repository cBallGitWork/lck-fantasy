import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Go } from "../../paths";
import { cx } from "../util/cx";
import { onPressOutside } from "../util/pressOutside";
import { GoLink } from "./GoLink";
import "./Menu.css";

/** One item: a link, or an action. `apart` sets it off under a rule, as `Delete league…` is; `off`
 *  greys an action that can't be chosen now, as a stream not live is; `on` is the page you are on, and `live`
 *  gives Live its dot, in the top bar's More. */
export type MenuItem = { label: string; apart?: boolean; on?: boolean; live?: boolean } & ({ go: Go } | { onChoose: () => void; off?: boolean });

/**
 * A key that opens a list of links and actions under it (the account menu, a league's Admin menu).
 * Esc, a choice or a click outside it closes it; Esc and a choice give focus back to its key. `startOpen` opens it at once, as a picture draws it.
 * The list ends level with its key's right; `fromLeft`, it starts level with its left, for a key at the left of a narrow window. `listClassName`, a look of its own (the top bar's More).
 */
export function Menu({ label, items, className, startOpen = false, fromLeft = false, listClassName }: { label: ReactNode; items: MenuItem[]; className?: string; startOpen?: boolean; fromLeft?: boolean; listClassName?: string }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  /** Closes it by its own keys: focus goes to its key before the list, which may hold it, goes. */
  const close = () => {
    key.current?.focus();
    setOpen(false);
  };
  useEffect(() => {
    if (!open || !root.current) return;
    const shut = () => setOpen(false);
    const stop = onPressOutside(document, root.current, shut);
    // A press on an embedded stream lands in its frame, never this page: the page losing focus shuts it too.
    window.addEventListener("blur", shut);
    return () => {
      stop();
      window.removeEventListener("blur", shut);
    };
  }, [open]);
  return (
    <span ref={root} className="menu" onKeyDown={(e) => {
        if (!open || e.key !== "Escape") return;
        // The menu alone, not the pop-up it may stand in.
        e.stopPropagation();
        close();
      }}>
      <button
        ref={key}
        type="button"
        className={cx("menu__key key-bare", className)}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label}
      </button>
      {open && (
        <span id={id} className={cx("menu__list", fromLeft && "menu__list--from-left", listClassName)}>
          {items.map((item) => {
            const cls = cx("menu__item key-bare", item.apart && "menu__item--apart", item.on && "menu__item--on", item.live && "menu__item--live");
            return "go" in item ? (
              <GoLink key={item.label} className={cls} go={item.go} current={item.on} onClick={close}>
                {item.label}
              </GoLink>
            ) : (
              <button
                key={item.label}
                type="button"
                className={cx(cls, item.off && "menu__item--off")}
                disabled={item.off}
                onClick={() => {
                  close();
                  item.onChoose();
                }}
              >
                {item.label}
              </button>
            );
          })}
        </span>
      )}
    </span>
  );
}
