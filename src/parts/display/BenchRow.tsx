import type { ReactNode } from "react";
import "./BenchRow.css";
import { PlayerName } from "./PlayerName";
import { ShirtTile } from "./ShirtTile";

/**
 * A bench player's row under the lineup (approved/home/, What binds 3 and 18): his number in the bench's order, his
 * role's icon and the role, a small shirt tile, then his team's bar, code and name. On a phone he is a
 * `StarterSlot`, a row as the starters'.
 */
export function BenchRow({
  order,
  icon,
  role,
  team,
  id,
  name,
}: {
  /** His place on the bench: 1 comes on first. */
  order: number;
  /** His role's icon: the Rift's, which a part can't import. */
  icon: ReactNode;
  role: string;
  team: string;
  /** His id, which his cake goes by (`Cake`). */
  id?: string;
  name: string;
}) {
  return (
    <div className="bench-row">
      <b className="bench-row__order">{order}</b>{" "}
      <span className="bench-row__role">
        <span className="bench-row__icon">{icon}</span>
        <span className="bench-row__role-name">{role}</span>
      </span>{" "}
      <ShirtTile team={team} size="row" />
      <PlayerName team={team} id={id} name={name} />
    </div>
  );
}
