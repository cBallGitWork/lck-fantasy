import type { ReactNode } from "react";
import { cx, PlayerName, ShirtTile, SwapMark, type SlotState } from "../parts";
import { RoleIcon } from "./RoleIcon";
import type { PersonRole } from "./roles";
import { ROLE_NAME } from "./words";
// Last: the row sets the icon's and the shirt's sizes.
import "./RiftBenchRow.css";

/**
 * A bench player's row beside the Rift, and on a phone under it (approved/points/, What binds 20 and 28;
 * approved/pick-team/, What binds 23): his order, shirt, role and name, the page's `note` under them and what stands
 * at the row's `end`. A key: `state` frames it, frames it with the swap mark, or lowers it a step, as a slot's.
 * `opens`: a row that opens something under itself (Points' Slots view on a phone), its frame left open at the foot.
 */
export function RiftBenchRow({
  order,
  role,
  team,
  id,
  name,
  mark,
  note,
  end,
  state,
  opens = false,
  onTap,
}: {
  order: number;
  role: PersonRole;
  team: string;
  /** His id, which his cake goes by (`Cake`). */
  id?: string;
  name: string;
  /** Beside his role, on his shirt's corner on a phone: an auto-sub's. */
  mark?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  state?: SlotState;
  opens?: boolean;
  onTap: () => void;
}) {
  const tapped = state === "tapped";
  return (
    <button
      type="button"
      className={cx("rift-bench-row key-bare", state && `rift-bench-row--${tapped && opens ? "open" : state}`)}
      aria-pressed={opens ? undefined : tapped}
      aria-expanded={opens ? tapped : undefined}
      onClick={onTap}
    >
      <b className="bench-row__order">{order}</b>{" "}
      <span className="bench-row__role">
        <RoleIcon role={role} solid unread className="bench-row__icon" />
        <span className="bench-row__role-name">{ROLE_NAME[role]}</span>
        {mark && <span className="bench-row__mark">{mark}</span>}
      </span>{" "}
      <ShirtTile team={team} size="row" className="bench-row__tile" />
      <PlayerName team={team} id={id} name={name} className="bench-row__name" />{" "}
      {note !== undefined && <span className="bench-row__note">{note}</span>}{" "}
      {(end !== undefined || state === "swap") && <span className="bench-row__end">{state === "swap" ? <SwapMark /> : end}</span>}
    </button>
  );
}
