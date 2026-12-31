import { cx } from "../util/cx";
import { VERSUS } from "../words";
import { Crest } from "./Crest";
import "./Versus.css";

/** One side of a series, as whom he plays: `v`, the other side's crest and its code, underlined when the row that opens the series is hovered. */
export const Versus = ({ team, className }: { team: string; className?: string }) => (
  <span className={cx("versus", className)}>
    {VERSUS} <Crest team={team} size="crestCell" /> <b className="hover-line">{team}</b>
  </span>
);
