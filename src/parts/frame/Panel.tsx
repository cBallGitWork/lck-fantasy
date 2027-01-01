import type { ReactNode } from "react";
import { cx } from "../util/cx";
// Table's CSS first, so `panel__rows` draws over an `own` Table's reverted rows.
import "../display/Table.css";
import "./SectionHead.css";
import "./Panel.css";
import "./Band.css";

/**
 * A panel: a section with no box round it (plate.md, Frame), a rule over it and its name in display
 * capitals. With no title, `label` names it for a screen reader. `flush` marks one whose head holds
 * more than its name, laid in a row at the body's size, as Home's object.
 * `titleAs="div"` draws the title as a row, not a heading, where `label` names the panel and the title
 * is more than its name (Home's live band: `Live`, the score, the game).
 * `band` stands the head on a band in place of the rule over it (plate.md, Parts).
 * `panel__rows` on a table gives it the ruled 40px rows, the panel's width.
 */
export function Panel({
  title,
  titleAs: Title = "h2",
  sub,
  label,
  flush,
  band,
  go,
  className,
  children,
}: {
  /** Words, or what stands in their place while they are edited (Leagues' Rename); on a flush band, more than words (Home's `Live`, the score). */
  title?: ReactNode;
  /** The title's element: a heading unless the title is more than the panel's name. */
  titleAs?: "h2" | "div";
  /** What sits after the title in 14/400 (`LCK 2027 · Split 2`; approved/leagues/). */
  sub?: ReactNode;
  label?: string;
  flush?: boolean;
  band?: boolean;
  /** A link at the band's right, as Home's `Points ›` (approved/home/). */
  go?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("panel", flush && "panel--flush", band && "panel--band", className)} aria-label={label}>
      {title && (
        <Title className={cx("panel__title display-face", band && "band")}>
          {title}
          {sub && <span className="panel__sub">{sub}</span>}
          {go && <span className="panel__go">{go}</span>}
        </Title>
      )}
      {children}
    </section>
  );
}
