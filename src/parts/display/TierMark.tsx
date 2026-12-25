import type { Tier } from "../../../convex/leagues/tiers";
import { count } from "../text/figures";
import { cx } from "../util/cx";
import { Hangul } from "./Hangul";
import { HINTS, tierHangul, tierName } from "../words";
import { Hint } from "./Hint";
import { RankMove } from "./Move";
import { TierCrest } from "./TierCrest";
import "./TierMark.css";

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

/**
 * Overall's tier by a team name (spec/08, Home's picture), one mark on every screen that shows it: the 48 crest,
 * the tier and its hangul, the rank and its move beneath. Unranked is the grey ring and its word alone.
 */
export function TierMark({ standing, className }: { standing: Standing; className?: string }) {
  const { tier, rank, move } = standing;
  const unranked = tier.tier === "unranked";
  return (
    <div className={cx("tier-mark", className)}>
      <TierCrest tier={tier.tier} home />
      <div>
        <div className="tier-mark__name">
          <Hint line={HINTS.tier}>{tierName(tier)}</Hint>
          <Hangul className="tier-mark__hangul quiet">{tierHangul(tier)}</Hangul>
        </div>
        {!unranked && rank !== null && (
          <div className="tier-mark__rank">
            <b className="num">{count(rank)}</b>
            <RankMove move={move} />
          </div>
        )}
      </div>
    </div>
  );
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
