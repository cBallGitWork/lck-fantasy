import type { ReactNode } from "react";
import type { RegionKey } from "../../../shared/region";
import { color } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./RegionBadge.css";

/** The badges are drawn in a box this wide and tall: the small drawings here and the chooser's lettered ones. */
export const BADGE_BOX = 120;

/** The LEC shield's outline, its white rim, the same at every size. */
export const SHIELD_RIM = "24,6 96,6 112,22 110,80 60,117 10,80 8,22";

/** A five-pointed star's corners about a centre: its points at `outer`, its waist at `inner`. */
export function starPoints(x: number, y: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, corner) => {
    const reach = corner % 2 ? inner : outer;
    const turn = ((corner * 36 - 90) * Math.PI) / 180;
    return `${(x + reach * Math.cos(turn)).toFixed(2)},${(y + reach * Math.sin(turn)).toFixed(2)}`;
  }).join(" ");
}

/** Each region's small drawing, with no lettering: the LCK's plain star, the LEC's shield with its ribbon. */
const DRAWING: Record<RegionKey, ReactNode> = {
  lck: <polygon points={starPoints(60, 63, 60, 25.5)} fill={color.badgePale} />,
  lec: (
    <>
      <polygon points={SHIELD_RIM} fill={color.badgePale} />
      <polygon points="19,32 101,32 100,76 60,104 20,76" fill={color.badgeShield} />
      <path d="M1 56 H119 L112 68 L119 80 H1 L8 68Z" fill={color.badgeRibbon} />
    </>
  ),
};

/**
 * Flol's own badge for a region, as the top bar's switcher draws it. Fixed artwork, never redrawn
 * (docs/design/approved/regions/badges.js, approved 30 Nov 2026); its larger drawings, with their
 * lettering, come with the pages that show them. The region's name stands beside it, so it says nothing itself.
 */
export function RegionBadge({ region, className }: { region: RegionKey; className?: string }) {
  return (
    <svg className={cx("region-badge", className)} viewBox={`0 0 ${BADGE_BOX} ${BADGE_BOX}`} aria-hidden="true">
      {DRAWING[region]}
    </svg>
  );
}
