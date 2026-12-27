import type { Tier } from "../../../convex/leagues/tiers";
import { cx } from "../util/cx";
import { tierName } from "../words";
import { TierCrest } from "./TierCrest";
import "./TierTag.css";

/** A manager's place on Overall: the tier the tier function gives, the rank and its move. Unranked has no rank. */
export interface Standing {
  tier: Tier;
  rank: number | null;
  /** Places moved: up positive, down negative. */
  move: number | null;
}

/** The manager's rank in one split, beside their Overall rank (spec/08, Overall tiers): the split's name, no tier. */
export interface SplitStanding {
  name: string;
  rank: number;
  move: number | null;
}

/** A table's tier (spec/08, the Overall table): the 24 crest and the short name, `Emerald I`. `className` and `nameClass`, a page's own, set them its way on a phone. */
export function TierTag({ tier, className, nameClass }: { tier: Tier; className?: string; nameClass?: string }) {
  return (
    <span className={cx("tier-tag", className)}>
      <TierCrest tier={tier.tier} />
      <span className={nameClass}>{tierName(tier)}</span>
    </span>
  );
}
