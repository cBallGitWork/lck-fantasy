import type { ReactNode } from "react";
import { cx } from "../../parts";
import "./LineMark.css";

/** Each mark Series draws (approved/series/, Marks): a K/D/A figure's, a scoring line's, and Player of the Game's crown. */
export type MarkKind = "kills" | "deaths" | "assists" | "blood" | "solo" | "steal" | "multi" | "gold" | "deathless" | "pog" | "tower" | "drake" | "baron" | "elder" | "quick";

const SKULL = "M8 1.5a5.5 5.5 0 0 0-5.5 5.5c0 1.7.8 3 2 3.9V13h7v-2.1c1.2-.9 2-2.2 2-3.9A5.5 5.5 0 0 0 8 1.5zM5.7 6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM10.3 6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z";
const DRAKE = "M1.5 12.5 3.5 7 2.5 1.5 7 5l4.5-1 3.5 4-3.5 1.5 2 3-5.5-1L6 14.5 5 11.5zM9.8 6.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z";

/** Each mark's drawing on a 16-unit square, as series.html's symbols: none of them Riot's (plate.md, A scoring line's mark). */
const DRAWN: Record<MarkKind, ReactNode> = {
  kills: (
    <>
      <path className="series__mark-stroke" d="M14 2 6.5 9.5" strokeWidth="2.2" />
      <path className="series__mark-stroke" d="M4 7l5 5M5.5 10.5 2.5 13.5" strokeWidth="1.6" />
    </>
  ),
  deaths: (
    <>
      <path fillRule="evenodd" d={SKULL} />
      <path className="series__mark-stroke" d="M6.5 13v1.5M9.5 13v1.5" strokeWidth="1.4" />
    </>
  ),
  assists: <path className="series__mark-stroke" d="M4.5 8.5V4M7 8V2.5M9.5 8V3M12 9V5M4.5 8.5 2.5 7.5M4.5 8.5V11a3.5 3.5 0 0 0 3.5 3.5h.5A3.5 3.5 0 0 0 12 11V9" strokeWidth="1.6" />,
  blood: <path d="M8 1.5S3.5 7 3.5 10.2a4.5 4.5 0 0 0 9 0C12.5 7 8 1.5 8 1.5z" />,
  solo: (
    <>
      <path d="M1 6.3h1.5L7 8l-4.5 1.7H1zM15 6.3h-1.5L9 8l4.5 1.7H15z" />
      <path className="series__mark-stroke" d="M8 2.5v2.2M8 11.3v2.2M5.5 3.5l1 1.5M10.5 3.5l-1 1.5" strokeWidth="1.3" />
    </>
  ),
  steal: <path d="M9.8 1 3 9h4l-1 6 7-8.5H8.8z" />,
  multi: <path className="series__mark-stroke" d="M8 1l1.8 4.3L14.5 5.7 11 8.8l1 4.7L8 11l-4 2.5 1-4.7L1.5 5.7l4.7-.4z" strokeWidth="1.5" />,
  gold: <path fillRule="evenodd" d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 4.3l3 3.2H9.2v4H6.8v-4H5z" />,
  deathless: (
    <>
      <path fillRule="evenodd" d={SKULL} />
      <path className="series__mark-cut" d="M2 14.5 14 1.5" strokeWidth="4" />
      <path className="series__mark-stroke" d="M2 14.5 14 1.5" strokeWidth="1.8" />
    </>
  ),
  pog: <path d="M2.5 13h11l1.5-8.5-4 3.5L8 2.5 5 8 1 4.5z" />,
  tower: <path d="M4 1.5h2v2h1.5v-2h1v2H10v-2h2V6l-1.5 1.5V13H13v1.5H3V13h2.5V7.5L4 6z" />,
  drake: <path fillRule="evenodd" d={DRAKE} />,
  baron: (
    <>
      <path className="series__mark-stroke" d="M1 9.5C3 6.5 5.3 5 8 5s5 1.5 7 4.5C13 12.5 10.7 14 8 14s-5-1.5-7-4.5z" strokeWidth="1.6" />
      <circle cx="8" cy="9.5" r="2.2" />
      <path d="M3 .8 5.2 4.8 2.8 5.5zM8 0l1.3 4H6.7zM13 .8l-2.2 4 2.4.7z" />
    </>
  ),
  elder: (
    <>
      <circle className="series__mark-stroke" cx="8" cy="8" r="7.2" strokeWidth="1.3" />
      <path fillRule="evenodd" transform="translate(2.6 2.6) scale(.68)" d={DRAKE} />
    </>
  ),
  quick: (
    <>
      <circle className="series__mark-stroke" cx="8" cy="9.5" r="5" strokeWidth="1.6" />
      <path className="series__mark-stroke" d="M8 9.5V6.8M6.3 1.5h3.4M8 1.5v3" strokeWidth="1.6" />
    </>
  ),
};

/**
 * A scoring line's mark in its own colour (plate.md, A scoring line's mark). `label` names it for a
 * reader where no word beside it does (a K/D/A figure, a coach's bare marks, the crown); `square` sets
 * it on a 32px square of its colour, over its word on Events.
 */
export function LineMark({ kind, label, square }: { kind: MarkKind; label?: string; square?: boolean }) {
  const svg = (
    <svg className={cx("series__mark", `series__mark--${kind}`)} viewBox="0 0 16 16" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {DRAWN[kind]}
    </svg>
  );
  return square ? <span className={`series__square series__square--${kind}`}>{svg}</span> : svg;
}
