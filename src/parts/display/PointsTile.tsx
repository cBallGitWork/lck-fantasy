import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./PointsTile.css";

/**
 * A player's fantasy points from a game or a series, in his week on Points and on both full cards: on the lit fill, as your
 * own points on Series (plate.md, Colour; Craig, 2 Jan 2027), so they stand apart from the result and the K/D/A beside them.
 * `series` is a series' sum, a step larger. `off`: points that don't count, or none yet, have no tile.
 */
export const PointsTile = ({ series = false, off = false, className, children }: { series?: boolean; off?: boolean; className?: string; children: ReactNode }) => (
  <b className={cx("points-tile num", series && "points-tile--series", off && "points-tile--off", className)}>{children}</b>
);
