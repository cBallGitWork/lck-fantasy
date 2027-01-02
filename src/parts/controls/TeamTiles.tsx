import { Crest } from "../display/Crest";
import { teamColour } from "../display/TeamBar";
import { cx } from "../util/cx";
import "./TeamTiles.css";

/** A team on offer: its value as the page sends it, its code, its name in full. */
export interface TeamOption {
  value: string;
  code: string;
  label: string;
}

/** One team to choose from a region's ten, each its crest and code, in the codes' order: the favourite team, at sign-up and in Settings. `labelledBy` is the id of what names it. */
export function TeamTiles({ teams, chosen, onChoose, labelledBy }: { teams: readonly TeamOption[]; chosen: string | null; onChoose: (team: string) => void; labelledBy: string }) {
  return (
    <div className="team-tiles" role="group" aria-labelledby={labelledBy}>
      {[...teams].sort((a, b) => a.code.localeCompare(b.code)).map(({ value, code, label }) => (
        <button key={value} type="button" className={cx("team-tiles__team", chosen === value && "team-tiles__team--on")} aria-pressed={chosen === value} aria-label={label} title={label} style={chosen === value ? { borderColor: teamColour(code) } : undefined} onClick={() => onChoose(value)}>
          <span aria-hidden="true">
            <Crest team={code} size="teamTileCrest" />
          </span>
          {code}
        </button>
      ))}
    </div>
  );
}
