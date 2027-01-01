import type { ReactNode } from "react";
import "./FootPlayer.css";
import { TeamBar } from "./TeamBar";

/**
 * The phone's one row for a tapped player (approved/pick-team/, What binds 19), which stands in the foot of the
 * window in place of a card: his team's bar, the code over his name, then what the page gives it: Captain as a state
 * or its key, and the link to his full card. Drawn on the frame's colour, as the frame round his row is.
 */
export function FootPlayer({ team, name, children }: { team: string; name: string; children: ReactNode }) {
  return (
    <div className="foot-player on-frame">
      <span className="foot-player__who">
        <TeamBar team={team} wide />
        <span>
          <span className="foot-player__team">{team}</span> <span className="foot-player__name">{name}</span>
        </span>
      </span>
      {children}
    </div>
  );
}
