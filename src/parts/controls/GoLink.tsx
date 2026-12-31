import { Link, type LinkComponentProps } from "@tanstack/react-router";
import type { MouseEventHandler, ReactNode } from "react";
import type { Go } from "../../paths";

/**
 * A link inside Flol, through the router: no page reload, and a path or param that doesn't exist
 * fails the typecheck (`Go`). Every part's internal link is one of these.
 */
export function GoLink({
  go,
  className,
  label,
  current,
  onClick,
  newTab = false,
  children,
}: {
  go: Go;
  className?: string;
  /** The link's name for screen readers, where its text is only `›`. */
  label?: string;
  /**
   * Marks the top bar's chosen item where it isn't the page's own path (Price changes is
   * under Stats). The router marks a link to the page you are on itself.
   */
  current?: boolean;
  /** Runs as the link is followed: a menu's closes the menu. */
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  /** Opens beside this page, which keeps what is typed in it. */
  newTab?: boolean;
  children: ReactNode;
}) {
  // `Go` is checked against PATHS, the router's own paths, so this one cast is safe.
  const target = go as unknown as LinkComponentProps;
  // A link to a place on a page (`/help#prices`) is the page you are on only at that place, never anywhere on its page.
  const active = go.hash === undefined ? undefined : { includeHash: true };
  return (
    <Link {...target} activeOptions={active} className={className} aria-label={label} aria-current={current ? "page" : undefined} onClick={onClick} {...(newTab && { target: "_blank" })}>
      {children}
    </Link>
  );
}
