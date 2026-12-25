import lck from "../../../data/lck/teams.json";
import lec from "../../../data/lec/teams.json";
import { measureVar, type MeasureKey } from "../../theme/tokens";
import { byFileName } from "../util/byFileName";
import { cx } from "../util/cx";
import "./Crest.css";

/** Each team's crest, held as data per competition (`data/<region>/crests/<code>.svg`), keyed by team code: no code is in two regions. */
const CRESTS = byFileName(import.meta.glob<string>("../../../data/*/crests/*.svg", { eager: true, query: "?url", import: "default" }));

/** The teams whose crest would sink into their region's ground, as each competition's data marks them (`crestOnDisc`). */
const ON_DISC: ReadonlySet<string> = new Set([...lck.teams, ...lec.teams].filter((team) => team.crestOnDisc).map((team) => team.code));

/** The teams whose crest shows on their region's ground but would sink into a dark block, as the video (`crestOnDark`). */
const ON_DARK: ReadonlySet<string> = new Set([...lck.teams, ...lec.teams].filter((team) => "crestOnDark" in team && team.crestOnDark).map((team) => team.code));

/**
 * A team's crest at a theme measure (docs/design/approved/crests/, lec-crests/); a dashed round box with its code where none
 * is drawn yet. One that would sink into its region's ground sits on a pale disc (plate.md, Rules 5): the box stays the
 * measure, the disc reaches a little past it and the crest sits a little inside. No crest stands on a square (plate.md, Parts, A crest). `onDark` is a crest on a dark block
 * (Live's video): one that would sink there takes the disc too (approved/live/, What binds 15). `bare` leaves the disc
 * off, for a crest on a tile of its team's own colour (Series' head).
 */
export function Crest({ team, size = "crest", onDark = false, bare = false }: { team: string; size?: MeasureKey; onDark?: boolean; bare?: boolean }) {
  const box = { width: measureVar(size), height: measureVar(size) };
  const url = CRESTS[team];
  if (!url) {
    return (
      <span className={cx("crest", "crest--none quiet")} style={box}>
        {team}
      </span>
    );
  }
  const alt = `${team} crest`;
  if (bare || (!ON_DISC.has(team) && !(onDark && ON_DARK.has(team)))) return <img className="crest" src={url} alt={alt} style={box} />;
  return (
    <span className="crest-disc" style={box}>
      <img className="crest crest--on-disc" src={url} alt={alt} />
    </span>
  );
}
