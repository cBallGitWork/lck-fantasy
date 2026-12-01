import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./LineMark.css";

/**
 * The scoring lines and figures drawn with their own mark (plate.md, A scoring line's mark;
 * docs/design/approved/series/, Marks): kills, deaths and assists; a player's lines; Player of the
 * Game; a coach's lines. Quadra and penta share one mark.
 */
export type LineKind =
  | "kills"
  | "deaths"
  | "assists"
  | "firstBlood"
  | "solo"
  | "steal"
  | "multi"
  | "gold"
  | "deathless"
  | "pog"
  | "firstTower"
  | "drakes"
  | "barons"
  | "elders"
  | "quickWin";

const SKULL = "M8 1.5a5.5 5.5 0 0 0-5.5 5.5c0 1.7.8 3 2 3.9V13h7v-2.1c1.2-.9 2-2.2 2-3.9A5.5 5.5 0 0 0 8 1.5zM5.7 6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM10.3 6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z";
const DRAKE = "M1.5 12.5 3.5 7 2.5 1.5 7 5l4.5-1 3.5 4-3.5 1.5 2 3-5.5-1L6 14.5 5 11.5zM9.8 6.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z";

/** Each mark, in the picture's 16-unit square; `line-mark__line` is drawn as a stroke, the rest filled. */
const MARK: Record<LineKind, ReactNode> = {
  kills: (
    <>
      <path className="line-mark__line line-mark__heavy" d="M14 2 6.5 9.5" />
      <path className="line-mark__line" d="M4 7l5 5M5.5 10.5 2.5 13.5" />
    </>
  ),
  deaths: (
    <>
      <path fillRule="evenodd" d={SKULL} />
      <path className="line-mark__line" d="M6.5 13v1.5M9.5 13v1.5" />
    </>
  ),
  assists: <path className="line-mark__line" d="M4.5 8.5V4M7 8V2.5M9.5 8V3M12 9V5M4.5 8.5 2.5 7.5M4.5 8.5V11a3.5 3.5 0 0 0 3.5 3.5h.5A3.5 3.5 0 0 0 12 11V9" />,
  firstBlood: <path d="M8 1.5S3.5 7 3.5 10.2a4.5 4.5 0 0 0 9 0C12.5 7 8 1.5 8 1.5z" />,
  solo: (
    <>
      <path d="M1 6.3h1.5L7 8l-4.5 1.7H1zM15 6.3h-1.5L9 8l4.5 1.7H15z" />
      <path className="line-mark__line line-mark__thin" d="M8 2.5v2.2M8 11.3v2.2M5.5 3.5l1 1.5M10.5 3.5l-1 1.5" />
    </>
  ),
  steal: <path d="M9.8 1 3 9h4l-1 6 7-8.5H8.8z" />,
  multi: <path className="line-mark__line" d="M8 1l1.8 4.3L14.5 5.7 11 8.8l1 4.7L8 11l-4 2.5 1-4.7L1.5 5.7l4.7-.4z" />,
  gold: <path fillRule="evenodd" d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 4.3l3 3.2H9.2v4H6.8v-4H5z" />,
  deathless: (
    <>
      <path fillRule="evenodd" d={SKULL} />
      <path className="line-mark__line line-mark__gap" d="M2 14.5 14 1.5" />
      <path className="line-mark__line" d="M2 14.5 14 1.5" />
    </>
  ),
  pog: <path d="M2.5 13h11l1.5-8.5-4 3.5L8 2.5 5 8 1 4.5z" />,
  firstTower: <path d="M4 1.5h2v2h1.5v-2h1v2H10v-2h2V6l-1.5 1.5V13H13v1.5H3V13h2.5V7.5L4 6z" />,
  drakes: <path fillRule="evenodd" d={DRAKE} />,
  barons: (
    <>
      <path className="line-mark__line" d="M1 9.5C3 6.5 5.3 5 8 5s5 1.5 7 4.5C13 12.5 10.7 14 8 14s-5-1.5-7-4.5z" />
      <circle cx="8" cy="9.5" r="2.2" />
      <path d="M3 .8 5.2 4.8 2.8 5.5zM8 0l1.3 4H6.7zM13 .8l-2.2 4 2.4.7z" />
    </>
  ),
  elders: (
    <>
      <circle className="line-mark__line line-mark__thin" cx="8" cy="8" r="7.2" />
      <path fillRule="evenodd" transform="translate(2.6 2.6) scale(.68)" d={DRAKE} />
    </>
  ),
  quickWin: (
    <>
      <circle className="line-mark__line" cx="8" cy="9.5" r="5" />
      <path className="line-mark__line" d="M8 9.5V6.8M6.3 1.5h3.4M8 1.5v3" />
    </>
  ),
};

/**
 * A scoring line's mark, in its own colour (plate.md, A scoring line's mark). With `label` a screen
 * reader names it (a coach's bare marks, a figure's kind); without, the word beside it names it and the
 * mark is skipped. `square` sets it on a filled square of its colour, as Series' Events.
 */
export function LineMark({ kind, label, square, className }: { kind: LineKind; label?: string; square?: boolean; className?: string }) {
  const mark = (
    <svg
      className={cx("line-mark", `line-mark--${kind}`, !square && className)}
      viewBox="0 0 16 16"
      {...(label && !square ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {MARK[kind]}
    </svg>
  );
  return square ? <span className={cx("line-mark-square", `line-mark--${kind}`, className)}>{mark}</span> : mark;
}
