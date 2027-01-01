import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { WarningTriangle } from "./WarningTriangle";
import "./Warning.css";

/**
 * A warning in words, said where the manager is looking (approved/transfers/, What binds 8): the yellow triangle and
 * yellow words on the dark plate, never the look of good news. A screen reader hears it as it comes. `small` is one
 * known before anything is tried, on a row; `figure` stands round a number (a price past the bank).
 */
export function Warning({ kind, className, children }: { kind?: "small" | "figure"; className?: string; children: ReactNode }) {
  const Box = kind === "figure" ? "span" : "p";
  return (
    <Box className={cx("warning on-plate", kind && `warning--${kind}`, className)} role={kind ? undefined : "alert"}>
      <WarningTriangle />
      <span>{children}</span>
    </Box>
  );
}
