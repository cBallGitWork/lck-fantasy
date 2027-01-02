import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./Select.css";

/** A choice from a list, 40px tall, edged. `bar`: 48 high on the strip's ground over a heavy rule, its arrow the site's own
 *  (Settings' country and time zone, the sign-up sheet's country), with `mark`, what stands before its words (a flag).
 *  `empty` shows until something is chosen (`Choose a team`). */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  empty,
  locked,
  bar = false,
  mark,
}: {
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  empty?: string;
  /** Greyed: it shows its value and can't be changed. */
  locked?: boolean;
  bar?: boolean;
  mark?: ReactNode;
}) {
  const list = (
    <select className={cx("select", bar && "select--bar", mark !== undefined && "select--marked", locked && "key-off")} disabled={locked} aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value as T)}>
      {value === null && (
        <option value="" disabled>
          {empty}
        </option>
      )}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
  if (!bar) return list;
  return (
    <span className="select-bar">
      {mark !== undefined && <span className="select-bar__mark">{mark}</span>}
      {list}
    </span>
  );
}

/** Options whose words are their values. */
export const plainOptions = <T extends string>(values: readonly T[]) => values.map((value) => ({ value, label: value }));
