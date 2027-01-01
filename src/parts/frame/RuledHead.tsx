import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./RuledHead.css";

/** A page's head over a heavy rule the page's width: its name at the left, its figure on the `Backdrop` at the right (Stats, Price changes). The page sets the gap, and how it folds on a narrow window. */
export const RuledHead = ({ className, children }: { className: string; children: ReactNode }) => <header className={cx("ruled-head", className)}>{children}</header>;
