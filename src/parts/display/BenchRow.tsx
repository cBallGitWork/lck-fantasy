import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { benchPlays } from "../words";
import "./BenchRow.css";
import { PlayerName } from "./PlayerName";
import { ShirtTile } from "./ShirtTile";

/**
 * A bench player's row under the lineup (approved/home/, What binds 3 and 18): his role's icon, his
 * order by his role (`1 · Mid`), a small shirt tile, his team's bar, code and name, then the week's opponents. On a phone he is a
 * `StarterSlot`, a row as the starters'.
 */
export function BenchRow({
  order,
  icon,
  role,
  team,
  id,
  name,
  note,
  go,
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
  /** The week's opponents: `v MKOI, G2`. */
  note: string;
  /** His card: the whole row is its link. */
  go?: Go;
}) {
  return (
    <div className="bench-row">
      <span className="bench-row__role">
        <span className="bench-row__icon">{icon}</span>
        <span className="bench-row__role-name">{benchPlays(order, role)}</span>
      </span>{" "}
      <ShirtTile team={team} size="row" />
      <PlayerName team={team} id={id} name={name} go={go} /> <span className="bench-row__against">{note}</span>
    </div>
  );
}
