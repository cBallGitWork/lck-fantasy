import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./Band.css";

/** The strip over a group inside a section (plate.md, Parts): a day, a week. `as` is a heading where the group is one a reader should find. */
export function Strip({ as: Tag = "div", className, children }: { as?: "div" | "h3"; className?: string; children: ReactNode }) {
  return <Tag className={cx("strip", className)}>{children}</Tag>;
}
