import { outcome, score, wonBy, type Score } from "../text/figures";
import { cx } from "../util/cx";
import "./ResultSquare.css";

/** A win or a loss on the player card, the coach card, Points' small card, Compare and Standings (plate.md, Colour): its `W` on green
 *  or its `L` on red. `small` is a team's last five, side by side; `phoneSmall` that size on a phone, where a series' cell is narrow. */
export const ResultSquare = ({ won, small = false, phoneSmall = false }: { won: boolean; small?: boolean; phoneSmall?: boolean }) => (
  <span className={cx("result-square", won && "result-square--won", small && "result-square--small", phoneSmall && "result-square--phone-small")}>{outcome(won)}</span>
);

interface SeriesProps {
  /** His team's side first. */
  s: Score;
  live?: boolean;
}

/** A finished series' square, before its score or his points; none while it is live or level. */
export function SeriesSquare({ s, live = false, phoneSmall }: SeriesProps & { phoneSmall?: boolean }) {
  const won = live ? undefined : wonBy(s);
  if (won === undefined) return null;
  return (
    <>
      <ResultSquare won={won} phoneSmall={phoneSmall} />{" "}
    </>
  );
}

/** How a series ended: its square, then `2–1` in plain ink. */
export const SeriesOutcome = (series: SeriesProps) => (
  <>
    <SeriesSquare {...series} />
    {score(series.s)}
  </>
);
