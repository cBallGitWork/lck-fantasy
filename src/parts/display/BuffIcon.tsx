import type { ReactNode } from "react";
import type { BuffEffect } from "../../../convex/squads/buffs";
import { cx } from "../util/cx";
import "./BuffIcon.css";

/** Each effect's mark, and the colour its tile takes. */
const ICON: Record<BuffEffect, { tile: "remake" | "limitless" | "captain"; mark: ReactNode }> = {
  benchBoost: { tile: "captain", mark: <path d="M3 16h18M4 13h16M5 16v4M19 16v4M12 10V3M8.5 6.5 12 3l3.5 3.5" /> },
  doubleCaptain: {
    tile: "captain",
    mark: (
      <>
        <circle className="buff-icon__back" cx="15.6" cy="9.4" r="7.4" />
        <circle className="buff-icon__fill" cx="9.2" cy="14" r="8.2" />
        <path className="buff-icon__cut" d="M12.4 11.3a4 4 0 1 0 0 5.4" />
      </>
    ),
  },
  coachMultiplier: {
    tile: "captain",
    mark: (
      <>
        <path d="M4 13a8 8 0 0 1 16 0" />
        <rect x="3" y="13" width="4" height="6" rx="1" />
        <rect x="17" y="13" width="4" height="6" rx="1" />
        <path d="M19 19c0 2-3 2.5-6 2.5" />
      </>
    ),
  },
  // Remake's.
  freeTransfers: {
    tile: "remake",
    mark: (
      <>
        <path d="M4.2 11A8 8 0 0 1 17 6M19.8 13A8 8 0 0 1 7 18" />
        <path className="buff-icon__fill" d="M21.5 1.5v9h-9zM2.5 22.5v-9h9z" />
      </>
    ),
  },
  limitless: { tile: "limitless", mark: <path d="M12 12c-1.8-2.7-3.4-4.2-5.4-4.2a4.2 4.2 0 0 0 0 8.4c2 0 3.6-1.5 5.4-4.2s3.4-4.2 5.4-4.2a4.2 4.2 0 0 1 0 8.4c-2 0-3.6-1.5-5.4-4.2z" /> },
};

/** A buff's icon, one way everywhere (plate.md, Colour): its mark on its own colour, grey (`off`) once it is played or can't be this week. The page sizes the tile with `className`. */
export function BuffIcon({ effect, off = false, className }: { effect: BuffEffect; off?: boolean; className?: string }) {
  const { tile, mark } = ICON[effect];
  return (
    <span className={cx("buff-icon", `buff-icon--${tile}`, off && "buff-icon--off", className)} aria-hidden="true">
      <svg viewBox="0 0 24 24">{mark}</svg>
    </span>
  );
}
