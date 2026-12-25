import { useId } from "react";
import type { Tier } from "../../../convex/leagues/tiers";
import { measureVar } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./TierCrest.css";

/** A tier by its name alone, with no division: what a crest or a tier's colour needs. */
type TierKind = Tier["tier"];
type Ranked = Exclude<TierKind, "unranked">;

/** The class that sets a tier's ranked colour as `color` (`--tier-*`, plate.md, Colour); none for Unranked. */
export const tierInk = (tier: TierKind) => (tier === "unranked" ? undefined : `tier-ink--${tier}`);

/**
 * Each tier's wings (docs/design/approved/tier-crests/crest.js, SHAPE): blades a side, how far they spread
 * and rise, lower fangs, and spikes over the gem (none, one, or Grandmaster's and Challenger's crown of three).
 */
const SHAPE: Record<Ranked, readonly [blades: number, spread: number, rise: number, fangs: number, spikes: 0 | 1 | 3]> = {
  iron: [1, 11, 7, 0, 0],
  bronze: [1, 13, 9, 0, 0],
  silver: [2, 15, 11, 0, 0],
  gold: [2, 17, 13, 1, 0],
  platinum: [2, 18, 15, 1, 0],
  emerald: [3, 19, 16, 1, 0],
  diamond: [3, 20, 17, 1, 1],
  master: [3, 21, 19, 2, 1],
  grandmaster: [4, 22, 19, 2, 3],
  challenger: [4, 23, 20, 2, 3],
};

/** The drawing's shading, as crest.js: each blade darker than the one before it, a fang's and the gem's dark side, the collar, a spike's, the gem's lit top. */
const SHADE = { blade: 0.13, fang: 0.3, gem: 0.3, collar: 0.42, spike: 0.25, light: 0.38 } as const;

/** One decimal, so a drawn number reads as crest.js's and never as `31.200000000000003`. */
const at = (n: number) => Math.round(n * 10) / 10;

const blade = (k: number, spread: number, rise: number) => {
  const tx = 24 + spread - k * 4.4;
  const ty = 22 - rise + k * 4.2;
  return `M25 ${at(28 - k * 0.8)} C ${at(tx - 3)} ${at(32 - k * 1.5)} ${at(tx + 4)} ${at(ty + 13)} ${at(tx)} ${at(ty)} C ${at(tx - 2.2)} ${at(ty + 9)} ${at(tx - 9 + k)} ${20 + k} 25 ${at(19 + k * 1.4)} Z`;
};
const fang = (f: number) => `M25 ${27 + f} L ${33 + f * 4} ${at(31 - f * 1.5)} L ${at(29.5 + f * 2.5)} ${at(36.5 - f * 2)} L 25.5 32 Z`;
const spike = (x: number, top: number, w: number) => [`M${x} ${top} L${at(x + w)} 12 L${x} 10.4 L${at(x - w)} 12 Z`, `M${x} ${top} L${at(x + w)} 12 L${x} 10.4 Z`] as const;
const CROWN = { 0: [], 1: [spike(24, 2, 2.6)], 3: [spike(24, 1, 2.6), spike(19.4, 5, 2), spike(28.6, 5, 2)] } as const;
const COLLAR = "M16.5 18 24 25 31.5 18 33 21.5 24 31 15 21.5z";
const GEM = "M24 10 29.5 18 24 37 18.5 18z";
const GEM_SIDE = "M24 10 29.5 18 24 37z";
const GEM_TOP = "M24 10 18.5 18 24 22 29.5 18z";

/** One wing, the left; the right is its mirror. Fangs sit under the blades, the widest last. */
function Wing({ tier, sheen, rim }: { tier: Ranked; sheen: string; rim: boolean }) {
  const [blades, spread, rise, fangs] = SHAPE[tier];
  return (
    <>
      {Array.from({ length: fangs }, (_, i) => fangs - 1 - i).map((f) => (
        <g key={`f${f}`}>
          <path d={fang(f)} />
          <path className="tier-crest__shade" d={fang(f)} opacity={SHADE.fang} />
        </g>
      ))}
      {Array.from({ length: blades }, (_, k) => (
        <g key={`b${k}`}>
          <path className={cx(rim && "tier-crest__rim")} d={blade(k, spread, rise)} />
          <path d={blade(k, spread, rise)} fill={sheen} />
          {k > 0 && <path className="tier-crest__shade" d={blade(k, spread, rise)} opacity={k * SHADE.blade} />}
        </g>
      ))}
    </>
  );
}

/**
 * Overall's tier mark (plate.md, Colour and Unranked; approved/tier-crests/): Flol's own winged crest in its
 * tier's colour, drawn after League's ranked crests and never Riot's art. Its blades multiply, spread and rise
 * from Iron to Challenger, whose gem and crown are `--ink`. Unranked is a grey ring. It bears no text: the
 * tier's name sits beside it. 24 wide in a row, 48 on Home's head and `large` between the splits, where its blades take a fine light rim.
 */
export function TierCrest({ tier, home = false, large = false, className }: { tier: TierKind; home?: boolean; large?: boolean; className?: string }) {
  const sheen = `${useId()}-sheen`;
  const width = { width: measureVar(large ? "tierCrestLarge" : home ? "tierCrestHome" : "tierCrest") };
  if (tier === "unranked") {
    return (
      <svg className={cx("tier-crest", "tier-crest--unranked", className)} style={width} viewBox="0 0 48 40" aria-hidden="true">
        <circle className="tier-crest__ring" cx="24" cy="21" r="12" />
        <path d="M24 12 29 20 24 31 19 20z" />
      </svg>
    );
  }
  const gold = cx(tier === "challenger" && "tier-crest__gold");
  const gemRim = cx((home || large) && "tier-crest__rim");
  return (
    <svg className={cx("tier-crest", tierInk(tier), className)} style={width} viewBox="0 0 48 40" aria-hidden="true">
      <defs>
        <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <stop className="tier-crest__light" offset="0" stopOpacity=".5" />
          <stop className="tier-crest__light" offset=".45" stopOpacity="0" />
          <stop className="tier-crest__shade" offset="1" stopOpacity=".45" />
        </linearGradient>
      </defs>
      <g>
        <Wing tier={tier} sheen={`url(#${sheen})`} rim={home || large} />
      </g>
      <g transform="translate(48 0) scale(-1 1)">
        <Wing tier={tier} sheen={`url(#${sheen})`} rim={home || large} />
      </g>
      {CROWN[SHAPE[tier][4]].map(([whole, side]) => (
        <g key={whole}>
          <path className={gold} d={whole} />
          <path className="tier-crest__shade" d={side} opacity={SHADE.spike} />
        </g>
      ))}
      <path className={gold} d={COLLAR} />
      <path className="tier-crest__shade" d={COLLAR} opacity={SHADE.collar} />
      <path className={cx(gold, gemRim)} d={GEM} />
      <path className="tier-crest__shade" d={GEM_SIDE} opacity={SHADE.gem} />
      <path className="tier-crest__light" d={GEM_TOP} opacity={SHADE.light} />
    </svg>
  );
}
