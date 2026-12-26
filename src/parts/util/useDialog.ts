import { useEffect, useRef, type RefObject } from "react";
import { inertOutside } from "../frame/pageFocus";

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
 * What a box over the page does while it is `open`: the page behind `shell` is inert, focus stays inside `box` and goes
 * back to where it was as it closes, and Esc closes it.
 */
export function useDialog(shell: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, onClose: () => void, open = true) {
  // A page may pass a new onClose each render. The focus effect runs once per opening and reads
  // the latest onClose from here, so typing in a field inside never throws focus to the first one.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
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
  }, [open, shell, box]);
}
