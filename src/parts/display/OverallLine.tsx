import { count } from "../text/figures";
import { cx } from "../util/cx";
import { HINTS, LEAGUE_NAME, tierName } from "../words";
import { Hint } from "./Hint";
import { RankMove } from "./Move";
import "./OverallLine.css";
import { TierCrest } from "./TierCrest";
import type { Standing } from "./TierMark";

/**
 * Overall as one line (approved/home/, What binds 1; plate.md, Parts): the tier's crest kept large, `Overall`, the
 * tier, the rank as a plain number (`48,211`), and its move on the flat chip. Unranked is the grey ring and its word
 * alone, with no rank.
 */
export function OverallLine({ standing, className }: { standing: Standing; className?: string }) {
  const { tier, rank, move } = standing;
  return (
    <div className={cx("overall-line", className)}>
      <TierCrest tier={tier.tier} home />
      <span className="overall-line__label">{LEAGUE_NAME.overall}</span>{" "}
      <span className="overall-line__tier">
        <Hint line={HINTS.tier}>{tierName(tier)}</Hint>
      </span>
      {tier.tier !== "unranked" && rank !== null && (
        <>
          {" "}
          <span className="overall-line__rank">{count(rank)}</span> <RankMove move={move} />
        </>
      )}
    </div>
  );
}
