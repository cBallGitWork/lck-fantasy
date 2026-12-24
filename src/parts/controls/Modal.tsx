import { useEffect, useRef, type ReactNode } from "react";
import { inertOutside } from "../frame/pageFocus";
import { cx } from "../util/cx";
import { firstClick } from "../util/firstClick";
import { CLOSE } from "../words";
import "./Modal.css";
import { OutlinedKey } from "./OutlinedKey";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where Tab moves focus to keep it inside: the first after the last, the last before the first; else nowhere. */
export function wrapFocus<T>(inside: readonly T[], active: T | null, back: boolean): T | undefined {
  const first = inside[0];
  const last = inside[inside.length - 1];
  if (back && active === first) return last;
  if (!back && active === last) return first;
  return undefined;
}

/**
 * A card (1056 wide) or a sheet (544) over a dimmed page: ✕ top right, Esc closes, the page behind
 * is inert and focus stays inside until it closes, then returns to where it was. `full` is the new look's full card
 * (approved/player-card/): a sheet 1,184 wide with a thin edge, `Close ✕` a quiet key at its top right corner; on a
 * phone the whole screen, the page behind not shown, its top row pinned with `name` at the left and Close at the right
 * (plate.md, The phone). `wide` is Compare's (approved/compare/): 1,280 wide, and a phone's top row as tall as its two
 * names need; `act`, a key beside Close in that row, on a phone only.
 */
export function Modal({
  kind,
  title,
  onClose,
  strong,
  name,
  wide,
  act,
  children,
}: {
  kind: "card" | "sheet" | "full";
  /** A full card's name in the phone's pinned top row, beside Close. */
  name?: ReactNode;
  /** A full card that is Compare's wider sheet. */
  wide?: boolean;
  /** A key in the phone's pinned top row, before Close; the page shows its own on the desk. */
  act?: ReactNode;
  /** A sheet that must stand out from the page (Transfers' confirm): a heavy `--ink` frame on `fill`. */
  strong?: boolean;
  /** The sheet's 20px title, and the dialog's name. */
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // A page may pass a new onClose each render. The focus effect runs once per opening and reads
  // the latest onClose from here, so typing in a field inside never throws focus to the first one.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const freePage = shell.current ? inertOutside(shell.current) : () => {};
    // Only what is drawn: a key shown on a phone alone, or on the desk alone, takes no focus where it is hidden.
    const inside = () => [...(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((e) => e.getClientRects().length > 0);
    inside()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !box.current) return;
      const next = wrapFocus(inside(), document.activeElement as HTMLElement | null, e.shiftKey);
      if (next) {
        e.preventDefault();
        next.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      freePage();
      before?.focus();
    };
  }, []);
  return (
    <div ref={shell} className={cx("modal", kind === "full" && "modal--full")}>
      <div className="modal__dim" onClick={firstClick(onClose)} />
      <div ref={box} className={cx("modal__box", `modal__box--${kind}`, wide && "modal__box--wide", strong && "modal__box--strong")} role="dialog" aria-modal="true" aria-label={title}>
        {kind === "full" ? (
          <div className="modal__top">
            <span className="modal__name">{name}</span>
            {act !== undefined && <span className="modal__act">{act}</span>}
            <OutlinedKey quiet onClick={onClose}>
              {CLOSE} <span aria-hidden="true">✕</span>
            </OutlinedKey>
          </div>
        ) : (
          <button type="button" className="modal__close key-bare" aria-label={CLOSE} onClick={onClose}>
            ✕
          </button>
        )}
        {kind === "sheet" && <h2 className="modal__title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
