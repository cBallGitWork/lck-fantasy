import type { Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import type { PlayerNews } from "./NewsStrip";
import { PlayerName } from "./PlayerName";
import { ShirtTile } from "./ShirtTile";
import "./WarningBar.css";
import { WarningTriangle } from "./WarningTriangle";

/**
 * The warning for a starter who may not play (approved/home/, What binds 6 and 16; plate.md, Parts): a dark bar that
 * is a link, a yellow triangle in its own box, his shirt tile, his team's bar, code and name, his news in yellow, its
 * note and `›` at the right. On a phone it is two lines, the player over his news and its note.
 */
export function WarningBar({ team, id, name, news, go }: { team: string; id?: string; name: string; news: PlayerNews; go: Go }) {
  return (
    <GoLink go={go} className="warning-bar on-plate">
      <span className="warning-bar__sign">
        <WarningTriangle size="sign" />
      </span>
      <ShirtTile team={team} size="row" className="warning-bar__tile" />
      <PlayerName team={team} id={id} name={name} className="warning-bar__player" /> <span className="warning-bar__flag">{news.flag}</span>{" "}
      <span className="warning-bar__note">{news.note}</span>
      <span className="warning-bar__go" aria-hidden="true">
        ›
      </span>
    </GoLink>
  );
}
