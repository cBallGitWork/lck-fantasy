import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./ViewToggle.css";

/** A key: its value alone, or a value with what the key shows (a role icon and a word on Stats). */
type ToggleOption<T extends string> = T | { value: T; label: ReactNode };

const valueOf = <T extends string>(o: ToggleOption<T>): T => (typeof o === "string" ? o : o.value);

/** Butted keys on `--bar`, the chosen one on `--ground`: `Rift view | Card view`. `filled` is the new look's filter (plate.md, Rules 17): one filled strip, its chosen cell underlined in ink; on a phone its cells share the width. */
export function ViewToggle<T extends string>({
  options,
  chosen,
  onChoose,
  label,
  filled,
}: {
  options: readonly ToggleOption<T>[];
  chosen: T;
  onChoose?: (option: T) => void;
  label?: string;
  filled?: boolean;
}) {
  return (
    <span className={cx("view-toggle", filled && "view-toggle--filled")} role="group" aria-label={label}>
      {options.map((option) => {
        const value = valueOf(option);
        return (
          <button
            key={value}
            type="button"
            className={cx("view-toggle__key", value === chosen && "view-toggle__key--on")}
            aria-pressed={value === chosen}
            onClick={() => onChoose?.(value)}
          >
            {typeof option === "string" ? option : option.label}
          </button>
        );
      })}
    </span>
  );
}
