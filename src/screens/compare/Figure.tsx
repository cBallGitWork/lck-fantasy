import { cx, orNone } from "../../parts";
import { better } from "./rules";
import { WORDS } from "./words";

/**
 * One side's figure of a marked pair (Season, a line's points): every figure is one weight, the lower in quiet ink,
 * a line's higher on the lit block, and the higher said to a screen reader; a level pair has no mark. `head`: the head's, on its backdrop.
 */
export function Figure({ of, pair, write, head }: { of: "left" | "right"; pair: readonly [number | null, number | null]; write: (n: number) => string; head?: boolean }) {
  const higher = better(...pair);
  const lower = higher !== null && higher !== of;
  return (
    <span className={cx("num", higher === of && !head && "compare__higher", lower && "compare__lower", lower && head && "compare__lower--head", lower && of === "right" && "compare__lower--far")}>
      {orNone(pair[of === "left" ? 0 : 1], write)}
      {higher === of && <span className="unseen">{WORDS.higher}</span>}
    </span>
  );
}
