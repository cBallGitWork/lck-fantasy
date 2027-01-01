import { useBlocker } from "@tanstack/react-router";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cx } from "../util/cx";
import { useDialog } from "../util/useDialog";
import { useWrapped } from "../util/usePhone";
import "./SideOver.css";

/**
 * A page's right column (approved/transfers/, What binds 24): beside the page where there is room; in a window of 1240
 * or under it is not drawn until `open`, and then stands over the whole page as a pop-up does, focus kept inside it
 * and Esc or the browser's Back closing it. It opens at its top, however far down it was left. `label` is its name for a screen reader.
 */
export function SideOver({ open, label, onClose, className, children }: { open: boolean; label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const over = useWrapped() && open;
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (over && box.current) box.current.scrollTop = 0;
  }, [over]);
  useDialog(box, box, onClose, over);
  useBlocker({
    shouldBlockFn: ({ action }) => {
      if (action !== "BACK") return false;
      // The router steps forward again to stay here. Shut only then, or what closing writes to the address lands on the page before.
      window.addEventListener("popstate", onClose, { once: true });
      return true;
    },
    enableBeforeUnload: false,
    disabled: !over,
  });
  return (
    <div ref={box} className={cx("side-over", over && "side-over--open", className)} {...(over && { role: "dialog", "aria-modal": true, "aria-label": label })}>
      {children}
    </div>
  );
}
