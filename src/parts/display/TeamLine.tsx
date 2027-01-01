import { cx } from "../util/cx";
import { teamColour } from "./TeamBar";
import "./TeamLine.css";

/** The line under a series' head (approved/series/, What binds 2; approved/live/, What binds 3): each team's colour on its own half, edge to edge of the page. */
export const TeamLine = ({ home, away, className }: { home: string; away: string; className?: string }) => (
  <div className={cx("team-line", className)} aria-hidden="true">
    <i style={{ background: teamColour(home) }} />
    <i style={{ background: teamColour(away) }} />
  </div>
);
