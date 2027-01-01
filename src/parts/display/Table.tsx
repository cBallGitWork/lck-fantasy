import { Fragment, type MouseEvent, type ReactNode } from "react";
import type { Go } from "../../paths";
import { measureVar, type MeasureKey } from "../../theme/tokens";
import { cx } from "../util/cx";
import { GoLink } from "../controls/GoLink";
import { selectable } from "../util/selectable";
import { openRow, WORDS } from "../words";
import "./Table.css";

export interface Column<R> {
  key: string;
  /** The head, 12px mid grey; empty for a column of marks. No column with one: the table has no head row. */
  head?: ReactNode;
  /** The head spans this many columns, the next ones' heads left out (Home's week band over its stars). */
  headSpan?: number;
  cell: (row: R) => ReactNode;
  /** Figures are right-aligned, in mono. */
  figure?: boolean;
  /** A width from the theme's measures; the other columns share what is left. */
  width?: MeasureKey;
  /** A long name ends in `…` at the column's width; this is its full text, shown on hover. */
  fullText?: (row: R) => string;
  /** The column the table is sorted by: its head in `--ink`, with ▼. */
  sorted?: boolean;
  /** Starts a group of columns, with a 1px rule on its left (Stats). */
  group?: boolean;
  /** A page's own class on the column's cells. */
  className?: string;
  /** A page's own class on the column's head. */
  headClass?: string;
}

/** A row under a row, one cell across the table, in a page's own class (Points' tier gaps under Overall). */
export type RowBelow = { className: string; cell: ReactNode };

/**
 * A sub-row above a row: a group's head (`Bench`, a week) in 12px `--quiet` on `--ground`, with what is
 * true of the whole group on its right.
 */
type SubRow = { head: ReactNode; aside?: ReactNode };

/** A row that opens something ends with `›`: a link (`go`) or a key (`onOpen`), named for screen readers. Or the whole row
 *  opens what the one link in its cells does (`wholeRow`), and `›` is only its sign. */
type RowOpen<R> = {
  /** A page's own class on the `›` cell and its head. */
  className?: string;
} & ({ name: (row: R) => string; go: (row: R) => Go } | { name: (row: R) => string; onOpen: (row: R) => void } | { wholeRow: true });

/**
 * A table: name far left, figures right-aligned, 40px rows, 12px heads in mid grey. For the wide
 * table (Stats), `stickyHead` and `stickyFirst` keep the head and the name column in place while the
 * table scrolls under them.
 */
export function Table<R>({
  columns,
  rows,
  rowKey,
  selected,
  rowClass,
  ruleAbove,
  subAbove,
  rowBelow,
  onRow,
  open,
  stickyHead,
  stickyFirst,
  label,
  own,
  className,
  strip = false,
  headRowClass,
}: {
  columns: Column<R>[];
  rows: R[];
  rowKey: (row: R) => string;
  /** The row drawn bold on `--bar` with a white left edge, such as yours in a league. */
  selected?: (row: R) => boolean;
  /** A page's own class on a row, such as the row Leagues' Remove picked. */
  rowClass?: (row: R) => string | undefined;
  /** A row with a `--rule` rule above it, starting a group such as a new week. */
  ruleAbove?: (row: R) => boolean;
  /** The sub-row drawn above a row, where it has one. */
  subAbove?: (row: R) => SubRow | undefined;
  /** The row drawn under a row, where it has one. */
  rowBelow?: (row: R) => RowBelow | undefined;
  /** What choosing a row does, by click, Enter or Space; none where it can't be chosen. */
  onRow?: (row: R) => (() => void) | undefined;
  open?: RowOpen<R>;
  stickyHead?: boolean;
  stickyFirst?: boolean;
  label?: string;
  /** A page's class that draws the table its own way: the part's rows, padding, rules and hover are off. */
  own?: string;
  /** A page's own class on a table drawn the part's way, such as for its least width. */
  className?: string;
  /** A page's own class on the head row. */
  /** In the look of a list: its heads on a strip, its rows taller. */
  strip?: boolean;
  headRowClass?: string;
}) {
  const span = columns.length + (open ? 1 : 0);
  const wholeRow = open !== undefined && "wholeRow" in open;
  const table = (
    <table className={cx("table", own && `table--own ${own}`, className, strip && "table--strip", stickyHead && "table--sticky-head", stickyFirst && "table--sticky-first")} aria-label={label}>
      <colgroup>
        {columns.map((c) => (
          <col key={c.key} style={c.width === undefined ? undefined : { width: measureVar(c.width) }} />
        ))}
        {open && <col className="table__go-col" />}
      </colgroup>
      {columns.some((c) => c.head !== undefined) && (
        <thead>
          <tr className={headRowClass}>
            {heads(columns).map((c) => (
              <th
                key={c.key}
                scope="col"
                colSpan={c.headSpan}
                className={cx(c.figure && "table__figure", c.group && "table__group", c.sorted && "table__sorted", c.headClass)}
                aria-sort={c.sorted ? "descending" : undefined}
              >
                {c.head}
              </th>
            ))}
            {open && <th scope="col" className={open.className} aria-label={wholeRow ? undefined : WORDS.open} />}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row) => (
          <Fragment key={rowKey(row)}>
            <Sub sub={subAbove?.(row)} span={span} />
            <tr
              className={cx(selected?.(row) && "table__row--selected", ruleAbove?.(row) && "table__row--rule", wholeRow && "table__row--opens", rowClass?.(row))}
              {...selectable(onRow?.(row))}
              {...(wholeRow && { onClick: followRowLink })}
            >
              {columns.map((c) => {
                const full = c.fullText?.(row);
                return (
                  <td
                    key={c.key}
                    className={cx(c.figure && "table__figure num", c.group && "table__group", full !== undefined && "table__truncate", c.className)}
                    title={full}
                  >
                    {c.cell(row)}
                  </td>
                );
              })}
              {open && (
                <td className={cx("table__go", open.className)}>
                  <OpenRow open={open} row={row} />
                </td>
              )}
            </tr>
            <Below below={rowBelow?.(row)} span={span} />
          </Fragment>
        ))}
      </tbody>
    </table>
  );
  // Wider than its column, as on a phone: the table scrolls in its own box, never the page (#592).
  return <div className={cx("table__fit", (stickyHead || stickyFirst) && "table__scroll")}>{table}</div>;
}

/** The columns with a head cell: one a head before it spans has none. */
function heads<R>(columns: Column<R>[]): Column<R>[] {
  return columns.filter((_, i) => !columns.slice(0, i).some((c, j) => j + (c.headSpan ?? 1) > i));
}

function Below({ below, span }: { below?: RowBelow; span: number }) {
  if (below === undefined) return null;
  return (
    <tr className={below.className}>
      <td colSpan={span}>{below.cell}</td>
    </tr>
  );
}

function Sub({ sub, span }: { sub?: SubRow; span: number }) {
  if (sub === undefined) return null;
  return (
    <tr className="table__sub">
      <td colSpan={span}>
        {sub.head}
        {sub.aside !== undefined && <span className="table__sub-aside">{sub.aside}</span>}
      </td>
    </tr>
  );
}

/** A press anywhere on a row follows its own link, Cmd, Ctrl or Shift held with it as on the link itself. A press on a
 *  link or key in the row is its own, and dragging over a row's words selects them. */
function followRowLink(e: MouseEvent<HTMLTableRowElement>) {
  if ((e.target as Element).closest("a, button") || window.getSelection()?.isCollapsed === false) return;
  const { ctrlKey, metaKey, shiftKey } = e;
  e.currentTarget.querySelector("a")?.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }));
}

function OpenRow<R>({ open, row }: { open: RowOpen<R>; row: R }) {
  if ("wholeRow" in open) return <span aria-hidden>›</span>;
  const label = openRow(open.name(row));
  return "go" in open ? (
    <GoLink go={open.go(row)} label={label}>
      ›
    </GoLink>
  ) : (
    <button type="button" aria-label={label} onClick={() => open.onOpen(row)}>
      ›
    </button>
  );
}
