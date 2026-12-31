import { outcome, score, wonBy, type Score } from "../text/figures";
import { cx } from "../util/cx";
import "./ResultSquare.css";

/** A win or a loss on the player card, the coach card and Points' small card (plate.md, Colour): its `W` on green or its `L` on red. */
export const ResultSquare = ({ won }: { won: boolean }) => <span className={cx("result-square", won && "result-square--won")}>{outcome(won)}</span>;

interface SeriesProps {
  /** His team's side first. */
  s: Score;
  live?: boolean;
}

/** A finished series' square, before its score or his points; none while it is live or level. */
export function SeriesSquare({ s, live = false }: SeriesProps) {
  const won = live ? undefined : wonBy(s);
  if (won === undefined) return null;
  return (
    <>
      <ResultSquare won={won} />{" "}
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
