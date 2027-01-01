import { cx } from "../util/cx";
import { dayInRow } from "../text/time";
import "./NewsStrip.css";
import { WarningTriangle } from "./WarningTriangle";

/** A player's news, as an admin writes it (spec/12, News): the flag and what it holds for, `Not starting` `Wed`. */
export interface PlayerNews {
  flag: string;
  note: string;
}

/**
 * A player's news on the dark plate (plate.md, Parts, The warning bar): the yellow triangle, the flag and its note in
 * yellow, never a yellow block. The part that holds it places it: across the foot of a starter's tile, or as a tag at
 * the end of his role's line on a phone.
 */
export function NewsStrip({ news, className }: { news: PlayerNews; className?: string }) {
  return (
    <span className={cx("news-strip on-plate", className)}>
      <WarningTriangle />
      <span>{news.flag}</span> <span className="news-strip__note">{dayInRow(news.note)}</span>
    </span>
  );
}
