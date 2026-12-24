import type { ReactNode } from "react";
import { VERSUS } from "../words";
import { Cake } from "./Cake";
import { CaptainMark } from "./CaptainMark";
import { Crest } from "./Crest";
import { Hint } from "./Hint";
import { NewsStrip, type PlayerNews } from "./NewsStrip";
import { ShirtTile } from "./ShirtTile";
import "./StarterSlot.css";
import { TeamBar } from "./TeamBar";

/** One of a starter's series in the week: its day and the other side's code, `Wed` `DK`. */
export interface SlotSeries {
  day: string;
  opponent: string;
}

/**
 * A starter in the week's lineup (approved/home/, What binds 3 and 18). Top to bottom: his role's icon and the role;
 * his shirt on a tile of his team's colour, the gold C on the Captain's and his news across its foot; his team's bar,
 * the team's code over his name; a line for each of his series: day, `v`, the other side's crest and code. On a phone
 * it is a row: the tile, the icon, then the role, the code and name, and his series on one line, his news a tag at the
 * end of the role's line.
 */
export function StarterSlot({
  icon,
  role,
  team,
  name,
  captain = false,
  captainLine,
  news,
  series,
}: {
  /** His role's icon: the Rift's, which a part can't import. */
  icon: ReactNode;
  /** The slot's role in words: `Mid`, or a Flex's with his own, `Flex · Top`. */
  role: string;
  team: string;
  name: string;
  captain?: boolean;
  /** The C's hover line, the multiplier from the competition's data: `Scores ×1.5 this week` (spec/12, Words). */
  captainLine?: string;
  news?: PlayerNews;
  series: readonly SlotSeries[];
}) {
  return (
    <div className="starter-slot">
      <div className="starter-slot__role">
        <span className="starter-slot__icon">{icon}</span>
        <span className="starter-slot__role-name">{role}</span>
      </div>
      <ShirtTile team={team} size="slot" className="starter-slot__tile">
        {captain &&
          (captainLine === undefined ? (
            <CaptainMark size="tile" className="starter-slot__mark" />
          ) : (
            <Hint line={captainLine} className="starter-slot__mark">
              <CaptainMark size="tile" />
            </Hint>
          ))}
        {news && <NewsStrip news={news} className="starter-slot__strip" />}
      </ShirtTile>
      {/* The same news for a phone, where it leaves the tile: each width hides the other, from a screen reader too. */}
      {news && <NewsStrip news={news} className="starter-slot__tag" />}
      <div className="starter-slot__who">
        <TeamBar team={team} wide />
        <div className="starter-slot__names">
          <span className="starter-slot__team">{team}</span>{" "}
          <span className="starter-slot__name">
            {name}
            <Cake name={name} />
          </span>
        </div>
      </div>
      <ul className="starter-slot__series">
        {series.map(({ day, opponent }) => (
          <li key={`${day} ${opponent}`}>
            <span className="starter-slot__day">{day}</span> <span className="starter-slot__versus">{VERSUS}</span> <Crest team={opponent} size="crestCell" />
            <span>{opponent}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
