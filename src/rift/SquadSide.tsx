import type { ReactNode } from "react";
import { cx } from "../parts";
import "./SquadSide.css";

/** What stands beside the squad on a desk (Pick Team, Points, and both squad pages between the splits). The page says where it goes on a narrow window. */
export const SquadSide = ({ as: Box = "div", className, children }: { as?: "div" | "aside"; className: string; children: ReactNode }) => <Box className={cx("squad-side", className)}>{children}</Box>;
