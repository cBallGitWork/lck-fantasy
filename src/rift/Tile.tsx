import { useContext, type ReactNode } from "react";
import { Cake, cx, Yours, selectable } from "../parts";
import { MarkBadge, type Mark } from "./MarkBadge";
import { NewsFlag } from "./NewsFlag";
import { PhoneRift } from "./phoneRift";
import { ofRift } from "./riftPlan";
import type { SlotKey } from "./roles";
import { Shirt } from "./Shirt";
import { SlotName } from "./SlotName";
import type { RiftPlace, RiftPoint } from "./slots";
import { ROLE_NAME } from "./words";
import "./Tile.css";

interface TileProps {
  /** His slot: its role strip on the Rift says Top, Flex or Coach, never the role a Flex plays, which his card says (Craig, 16 Nov 2026). */
  slot?: SlotKey;
  name: string;
  team: string;
  /** Where the tile's centre stands on the Rift, the same or a desk's and a phone's; a bench tile stands in its bar. */
  at?: RiftPoint | RiftPlace;
  mark?: Mark;
  /** The C inside the card's top right corner, never past it, so no tile beside his covers it: Bot's stands by Support's (Pick Team). */
  markInside?: boolean;
  /** His news (`Not starting`): a yellow warning triangle on his role strip, the word in his card. */
  flag?: string;
  /** One of your players. */
  me?: boolean;
  /** His price in a dark chip over the card (front door). */
  price?: ReactNode;
  /** A `×` at the card's top left: tapping the tile sells him (front door). */
  sell?: boolean;
  /** The week's points, in the dark band under the name. */
  points?: ReactNode;
  /** The band's line: the week's fixtures (Pick Team), or each series' points under the points. */
  line?: ReactNode;
  /** On a phone's Rift, his points and line in the room the points have alone, under a smaller shirt (Points). */
  snug?: boolean;
  selected?: boolean;
  /** `dim` while another tile is being moved, or a bench player who didn't play; `fit` where it could go. */
  state?: "dim" | "fit";
  /** An empty slot (front door): dashed, `name` its role, `+` under it. */
  empty?: boolean;
  onSelect?: () => void;
}

/**
 * One player on the Rift or the bench, as the approved picture draws him (docs/design/approved/pick-team/):
 * his price chip on the front door; on the Rift, his role strip; his team's kit on a solid card with C past its
 * top right corner and his news on the strip; his team code and name on a white plate; then a band: his
 * points and series, or his fixtures.
 */
export function Tile(p: TileProps) {
  const phone = useContext(PhoneRift);
  const point = p.at && ("desk" in p.at ? (phone ? p.at.phone : p.at.desk) : p.at);
  return (
    <div
      className={cx("tile", !point && "tile--bench", p.selected && "tile--selected", p.state && `tile--${p.state}`, p.empty && "tile--empty", p.snug && "tile--snug")}
      style={point && { left: ofRift(point[0]), top: ofRift(point[1]) }}
      {...selectable(p.onSelect, p.selected)}
    >
      {p.price !== undefined && <div className="tile__price num">{p.price}</div>}
      <div className="tile__card">
        {point && p.slot && (
          <div className="tile__slot">
            <SlotName slot={p.slot} label={ROLE_NAME[p.slot]} />
          </div>
        )}
        {p.sell && (
          <span className="tile__sell" aria-hidden="true">
            ×
          </span>
        )}
        {p.flag && <NewsFlag flag={p.flag} />}
        {p.mark && <MarkBadge mark={p.mark} size="tile" className={cx("tile__mark", p.markInside && "tile__mark--inside")} />}
        <Shirt team={p.team} kit />
      </div>
      <div className={cx("tile__name", p.me && "yours")} title={p.name}>
        {p.team && <span className="tile__team">{p.team} </span>}
        {p.name}
        {p.me && <Yours />}
        <Cake name={p.name} />
      </div>
      {p.points !== undefined && <div className="tile__points num">{p.points}</div>}
      {p.line !== undefined && <div className={cx("tile__line quiet", p.points === undefined && "tile__line--fixtures")}>{p.line}</div>}
    </div>
  );
}
