import type { ReactNode } from "react";
import { ShirtTile } from "../../../parts";

/** A team's shirt on its colour, beside the sum or the name it stands for. */
export const SumTile = ({ team }: { team: string }) => <ShirtTile team={team} size="sum" />;

/** A name in the display face, his team's code before it, over what he is here. */
export function Named({ team, name, children }: { team?: string; name: string; children: ReactNode }) {
  return (
    <div className="help__named">
      <span className="help__name">
        {team && <span className="help__code">{team} </span>}
        {name}
      </span>
      <span className="help__is">{children}</span>
    </div>
  );
}
