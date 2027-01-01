import { cx } from "../util/cx";
import { teamColour } from "./TeamBar";
import "./TeamLine.css";

/** The line under a series' head (approved/series/, What binds 2; approved/live/, What binds 3) and under Compare's (approved/compare/, 8): each
 *  team's colour on its own half, edge to edge of the page. With no `away` yet, its half is a plain rule. */
export const TeamLine = ({ home, away, className }: { home: string; away?: string; className?: string }) => (
  <div className={cx("team-line", className)} aria-hidden="true">
    <i style={{ background: teamColour(home) }} />
    <i style={away === undefined ? undefined : { background: teamColour(away) }} />
  </div>
);
