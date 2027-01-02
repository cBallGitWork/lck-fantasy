import type { ReactNode } from "react";
import type { MeasureKey } from "../../theme/tokens";
import { Crest } from "../display/Crest";
import { inkOnTeam, teamColour } from "../display/TeamBar";
import { cx } from "../util/cx";
import { Backdrop } from "./Backdrop";
import "./TeamHead.css";

/** A head in a team's colour, its crest on a dark block cut on a slant, its words in the ink that reads on the colour; on
 *  the region's backdrop with no team chosen (the sign-up windows, Settings' team). The page gives it its height, and the
 *  crest's measure. */
export function TeamHead({ team, crest, className, children }: { team?: string; crest: MeasureKey; className?: string; children: ReactNode }) {
  return (
    <div className={cx("team-head", className)} style={team ? { background: teamColour(team), color: inkOnTeam(team) } : undefined}>
      {team ? (
        <span className="team-head__slat" aria-hidden="true">
          <Crest team={team} size={crest} onDark />
        </span>
      ) : (
        <Backdrop />
      )}
      {children}
    </div>
  );
}
