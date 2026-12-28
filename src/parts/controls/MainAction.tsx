import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { useOffWhileOffline } from "../util/online";
import type { Go } from "../../paths";
import { GoLink } from "./GoLink";
import "./MainAction.css";

/**
 * The screen's one main action, the filled key in the act colour (`Save team`). Off, it is grey (`.key-off`), with the
 * reason beside it (`No changes`).
 */
export function MainAction({
  children,
  onClick,
  disabledReason,
  wide,
  tall,
  sends,
  className,
  keyClassName,
}: {
  children: ReactNode;
  onClick?: () => void;
  /** Set when the action can't be taken, as the reason; empty where the page says it already. */
  disabledReason?: string;
  /** As wide as its box (Pick Team's Save panel). */
  wide?: boolean;
  /** As tall as its box (the save bar's key; the profile's Follow, in the head and in the foot bar). */
  tall?: boolean;
  /** A key that sends a change (Save, Confirm, Play, Create, Follow): off while the connection is down, as the offline line says, so
   *  nothing queues to land later (spec/12). */
  sends?: boolean;
  /** The page's own class on the action, and on its key (Settings' save bar: the key's width and height). */
  className?: string;
  keyClassName?: string;
}) {
  const off = useOffWhileOffline(disabledReason, sends);
  return (
    <span className={cx("main-action", wide && "main-action--wide", tall && "main-action--tall", className)}>
      {off && <span className="main-action__reason">{disabledReason}</span>}
      <button type="button" className={cx("main-action__key", off && "key-off", keyClassName)} disabled={off} onClick={onClick}>
        {children}
      </button>
    </span>
  );
}

/** The filled key where the action is only to go to a page (the landing page's `Pick your squad ›`): a link in the key's look. */
export function MainLink({ go, className, children }: { go: Go; className?: string; children: ReactNode }) {
  return (
    <GoLink go={go} className={cx("main-action__key", "main-action__key--link", className)}>
      {children} ›
    </GoLink>
  );
}
