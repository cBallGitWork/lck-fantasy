import { count } from "../text/figures";
import { cx } from "../util/cx";
import { HINTS, LEAGUE_NAME, tierName } from "../words";
import { Hint } from "./Hint";
import { RankMove } from "./Move";
import "./OverallLine.css";
import { TierCrest } from "./TierCrest";
import type { SplitStanding, Standing } from "./TierTag";

/**
 * Overall as one line (approved/home/, What binds 1; plate.md, Parts): the tier's crest kept large, `Overall`, the
 * tier, the rank as a plain number (`48,211`), and its move on the flat chip. Unranked is the grey ring and its word
 * alone, with no rank. `compact` stands in a narrow column: the crest beside two lines (approved/points/, What binds 10).
 * From the season's second split, `split` is the manager's rank in the split being played, on a second line beside the crest.
 */
export function OverallLine({ standing, split, compact = false, className }: { standing: Standing; split?: SplitStanding; compact?: boolean; className?: string }) {
  const { tier, rank, move } = standing;
  const ranked = tier.tier !== "unranked" && rank !== null;
  return (
    <div className={cx("overall-line", compact && "overall-line--compact", ranked && split && "overall-line--split", className)}>
      <TierCrest tier={tier.tier} home />
      <span className="overall-line__label caps-label">{LEAGUE_NAME.overall}</span>{" "}
      <span className="overall-line__tier">
        <Hint line={HINTS.tier}>{tierName(tier)}</Hint>
      </span>
      {ranked && (
        <>
          {" "}
          <span className="overall-line__rank">{count(rank)}</span> <RankMove move={move} />
        </>
      )}
      {ranked && split && (
        <span className="overall-line__second">
          {" "}
          <span className="overall-line__label caps-label">{split.name}</span> <span className="overall-line__rank">{count(split.rank)}</span> <RankMove move={split.move} />
        </span>
      )}
    </div>
  );
}
