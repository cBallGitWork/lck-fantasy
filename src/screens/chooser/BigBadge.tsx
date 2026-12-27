import "@fontsource-variable/cinzel";
import type { RegionKey } from "../../../shared/region";
import { color } from "../../theme/tokens";

// Flol's badge for a region with its lettering, as the chooser draws it at 176px: fixed artwork, never redrawn
// (docs/design/approved/regions/badges.js, approved 30 Nov 2026). The top bar's small drawings are RegionBadge's.

/** The lettering's faces: the badges' Roman capitals, and the text face for the LEC's bands. */
const ROMAN = '"Cinzel Variable", Cinzel, Georgia, serif';
const SANS = "var(--font-sans)";

/** A five-pointed star's corners about a centre: its points at `outer`, its waist at `inner`. */
function starPoints(x: number, y: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, corner) => {
    const reach = corner % 2 ? inner : outer;
    const turn = ((corner * 36 - 90) * Math.PI) / 180;
    return `${(x + reach * Math.cos(turn)).toFixed(2)},${(y + reach * Math.sin(turn)).toFixed(2)}`;
  }).join(" ");
}

/** The magpie cut into the star as a bust, its white shoulder patch and its eye. */
const BUST = "M46.4 58.2 C46.8 52.5 48.6 47.5 49.6 42.5 C49.8 35.4 53.6 31 58.6 29.8 C62.8 29.4 66.2 31.4 68.4 34.6 C72.6 34.6 77.6 36.2 81.5 38.7 L70 42.4 L70.6 45 C70 49.6 71.2 54 73.8 58.6 L72 62.6 L60 54.8 L48 62.6Z";
const PATCH = "M49.4 51.4 C52.6 49.8 56.6 50.8 58.8 52.9 L49 59.3 C48.7 56.6 48.9 54 49.4 51.4Z";

function Lck() {
  const pale = color.badgePale;
  return (
    <>
      <polygon points={starPoints(60, 44, 40, 17)} fill={pale} />
      <path d={BUST} fill={color.badgeCut} />
      <path d={PATCH} fill={pale} />
      <circle cx="65.4" cy="37.6" r="1.25" fill={pale} />
      <text fontFamily={ROMAN} fill={pale}>
        <tspan x="23" y="108" fontSize="40" fontWeight="500">
          L
        </tspan>
        <tspan x="50" y="101" fontSize="26" fontWeight="700" letterSpacing="6">
          CK
        </tspan>
      </text>
      <text fontFamily={ROMAN} fontWeight="700" x="25.5" y="116.5" fontSize="7" textLength="71" fill={pale}>
        FLOL · KOREA
      </text>
    </>
  );
}

function Lec() {
  const pale = color.badgePale;
  const band = { fontFamily: SANS, fontWeight: 700, fontSize: 8, letterSpacing: 2.6, fill: pale, textAnchor: "middle" } as const;
  return (
    <>
      <polygon points="24,6 96,6 112,22 110,80 60,117 10,80 8,22" fill={pale} />
      <polygon points="27,12 93,12 105,25 103.5,77 60,109 16.5,77 15,25" fill={color.badgeShield} />
      <polyline points="21,68 20,28 29,24 91,24 100,28 99,68" fill="none" stroke={pale} strokeWidth="1.5" />
      <text {...band} x="61.3" y="21.3">
        EUROPE
      </text>
      <text fontFamily={ROMAN} fontWeight="900" x="60.5" y="55.5" fontSize="32" letterSpacing="1" fill={pale} textAnchor="middle">
        LEC
      </text>
      <path d="M2 71 H16 V88 H2 L7 79.5Z" fill={color.badgeRibbonEnd} />
      <path d="M118 71 H104 V88 H118 L113 79.5Z" fill={color.badgeRibbonEnd} />
      <path d="M9 84 L16 88 V84Z" fill={color.badgeRibbonFold} />
      <path d="M111 84 L104 88 V84Z" fill={color.badgeRibbonFold} />
      <path d="M9 67 Q60 62 111 67 V84 Q60 79 9 84Z" fill={color.badgeRibbon} />
      <path id="chooser-ribbon" d="M13.3 79.6 Q61.3 74.6 109.3 79.6" fill="none" />
      <text {...band} fontSize="10">
        <textPath href="#chooser-ribbon" startOffset="50%">
          FANTASY
        </textPath>
      </text>
      <text {...band} x="61.3" y="93">
        FLOL
      </text>
    </>
  );
}

/** A region's badge with its lettering. The region's name stands beside it, so it says nothing itself. */
export function BigBadge({ region }: { region: RegionKey }) {
  return (
    <svg className="chooser__badge" viewBox="0 0 120 120" aria-hidden="true">
      {region === "lec" ? <Lec /> : <Lck />}
    </svg>
  );
}
