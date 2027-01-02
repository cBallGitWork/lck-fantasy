import { LiveMark, seriesResult, type OpponentSeries } from "../../parts";
import type { PointsPlayer } from "./types";

/** How a series ended, from his side: `W 2–1`; live, the score so far; to come, its time. */
export const endOf = (s: PointsPlayer["series"][number]) => (s.state === "next" ? s.local : seriesResult(s.score, s.state === "live"));

/** His week as his row says it: each series its day and opponent, then how it ended, `Live` after a live one's score. */
export const weekOf = ({ series }: PointsPlayer): OpponentSeries[] =>
  series.map((s) => ({
    day: s.day,
    opponent: s.opponent,
    end: (
      <>
        <span className="num">{endOf(s)}</span>
        {s.state === "live" && <LiveMark bare />}
      </>
    ),
  }));
