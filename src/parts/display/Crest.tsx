import { measureVar, type MeasureKey } from "../../theme/tokens";
import { byFileName } from "../util/byFileName";
import { cx } from "../util/cx";
import "./Crest.css";

/** Each team's crest, held as data per competition (`data/<region>/crests/<code>.svg`), keyed by team code: no code is in two regions. */
const CRESTS = byFileName(import.meta.glob<string>("../../../data/*/crests/*.svg", { eager: true, query: "?url", import: "default" }));

/** A team's crest at a theme measure (docs/design/approved/crests/, lec-crests/); a dashed round box with its code where none is drawn yet. */
export function Crest({ team, size = "crest" }: { team: string; size?: MeasureKey }) {
  const box = { width: measureVar(size), height: measureVar(size) };
  const url = CRESTS[team];
  return url ? (
    <img className="crest" src={url} alt={`${team} crest`} style={box} />
  ) : (
    <span className={cx("crest", "crest--none quiet")} style={box}>
      {team}
    </span>
  );
}
