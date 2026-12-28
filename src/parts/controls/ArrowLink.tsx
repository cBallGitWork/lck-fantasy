import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { GoLink } from "./GoLink";
import "./ArrowLink.css";

/**
 * A link that names where it goes and ends with `›`; one leaving Flol (`out`, its address) ends with `↗`.
 * At least 24 to hit, even where a grid draws it shorter (Series' VOD).
 */
export function ArrowLink({ children, ...to }: { children: ReactNode } & ({ go: Go } | { out: string })) {
  if ("out" in to) {
    return (
      <a className="arrow-link hit-target" href={to.out} target="_blank" rel="noreferrer">
        {children} ↗
      </a>
    );
  }
  return (
    <GoLink go={to.go} className="arrow-link hit-target">
      {children} ›
    </GoLink>
  );
}

/**
 * A link's words where what holds them is the link (the profile's Highest, whose whole cell is the tap): its look,
 * ending `›`, with no target of its own.
 */
export function GoWord({ children }: { children: ReactNode }) {
  return <span className="arrow-link arrow-link--word">{children} ›</span>;
}
