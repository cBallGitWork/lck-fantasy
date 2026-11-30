import type { ReactNode } from "react";
import { cx } from "../util/cx";
// Table's CSS first, so `panel__rows` draws over an `own` Table's reverted rows.
import "../display/Table.css";
import "./Panel.css";

/**
 * A panel (plate.md, Parts): on `--paper`, a 1px `--line` round it, a 2px `--text` rule on top, its
 * title 16/700 and its contents 16 in. Pick Team's buffs, bench and Save, and its side column. With no
 * title, `label` names it for a screen reader. `band` sets the title on the `--head-band` band in place
 * of the rule, as every panel from Transfers on (Craig, 26 Nov 2026). `flush` runs its contents edge to
 * edge, as Home's object and Transfers' List view; a flush panel's band lays its parts in a row.
 * `titleAs="div"` draws the title as a row, not a heading, where `label` names the panel and the title
 * is more than its name (Home's live band: `Live`, the score, the game).
 * `panel__rows` on a table gives it the ruled 40px rows, edge to edge in any panel.
 */
export function Panel({
  title,
  titleAs: Title = "h2",
  sub,
  label,
  band,
  flush,
  go,
  className,
  children,
}: {
  /** Words, or what stands in their place while they are edited (Leagues' Rename); on a flush band, more than words (Home's `Live`, the score). */
  title?: ReactNode;
  /** The title's element: a heading unless the title is more than the panel's name. */
  titleAs?: "h2" | "div";
  /** What sits after the title in 14/400 (`LCK 2027 · Split 2`; approved/leagues/). */
  sub?: string;
  label?: string;
  band?: boolean;
  flush?: boolean;
  /** A link at the band's right, as Home's `Points ›` (approved/home/). */
  go?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("panel", band && "panel--band", flush && "panel--flush", className)} aria-label={label}>
      {title && (
        <Title className="panel__title">
          {title}
          {sub && <span className="panel__sub">{sub}</span>}
          {go && <span className="panel__go">{go}</span>}
        </Title>
      )}
      {children}
    </section>
  );
}
