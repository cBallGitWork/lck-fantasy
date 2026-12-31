import type { ReactNode } from "react";
import type { RegionKey } from "../../../shared/region";
import { color } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./RegionBadge.css";

/** The badges are drawn in a box this wide and tall. */
const BADGE_BOX = 120;

/** The LEC shield's outline, its white rim. */
const SHIELD_RIM = "24,6 96,6 112,22 110,80 60,117 10,80 8,22";

/** A five-pointed star's corners about a centre: its points at `outer`, its waist at `inner`. */
function starPoints(x: number, y: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, corner) => {
    const reach = corner % 2 ? inner : outer;
    const turn = ((corner * 36 - 90) * Math.PI) / 180;
    return `${(x + reach * Math.cos(turn)).toFixed(2)},${(y + reach * Math.sin(turn)).toFixed(2)}`;
  }).join(" ");
}

/** The magpie cut into the star as a bust, and its white shoulder patch, drawn about (60, 44) and set on the small star half as big again. */
const BUST = "M46.4 58.2 C46.8 52.5 48.6 47.5 49.6 42.5 C49.8 35.4 53.6 31 58.6 29.8 C62.8 29.4 66.2 31.4 68.4 34.6 C72.6 34.6 77.6 36.2 81.5 38.7 L70 42.4 L70.6 45 C70 49.6 71.2 54 73.8 58.6 L72 62.6 L60 54.8 L48 62.6Z";
const PATCH = "M49.4 51.4 C52.6 49.8 56.6 50.8 58.8 52.9 L49 59.3 C48.7 56.6 48.9 54 49.4 51.4Z";
const magpie = (
  <g transform="translate(60 63) scale(1.5) translate(-60 -44)">
    <path d={BUST} fill={color.badgeCut} />
    <path d={PATCH} fill={color.badgePale} />
    <circle cx="65.4" cy="37.6" r="1.25" fill={color.badgePale} />
  </g>
);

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
 * Flol's own badge for a region, as the top bar's switcher draws it, its star plain; `large`, over 32px, has the magpie in the
 * star (the home page's). Fixed artwork, never redrawn (docs/design/approved/regions/badges.js, approved 30 Nov 2026), its
 * lettered form on no page. The region's name stands beside it, so it says nothing itself.
 */
export function RegionBadge({ region, large = false, className }: { region: RegionKey; large?: boolean; className?: string }) {
  return (
    <svg className={cx("region-badge", className)} viewBox={`0 0 ${BADGE_BOX} ${BADGE_BOX}`} aria-hidden="true">
      {DRAWING[region]}
      {large && region === "lck" && magpie}
    </svg>
  );
}
