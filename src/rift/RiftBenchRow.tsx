import type { ReactNode } from "react";
import { benchPlays, cx, PlayerName, ShirtTile, SwapMark, type SlotState } from "../parts";
import { RoleIcon } from "./RoleIcon";
import type { PersonRole } from "./roles";
import { ROLE_NAME } from "./words";
// Last: the row sets the icon's and the shirt's sizes.
import "./RiftBenchRow.css";

/**
 * A bench player's row beside the Rift, or under it in a narrow window; on a phone he is a `StarterSlot`, a row as List view's (approved/points/, What binds 20 and 28;
 * approved/pick-team/, What binds 23): his shirt, his order by his role (`1 · Mid`) over his name, the page's `note` under them, on one line as List view's in a narrow window, and what stands
 * at the row's `end`. A key: `state` frames it, frames it with the swap mark, or lowers it a step, as a slot's.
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
  onTap,
}: {
  order: number;
  role: PersonRole;
  team: string;
  /** His id, which his cake goes by (`Cake`). */
  id?: string;
  name: string;
  /** Beside his role: an auto-sub's. */
  mark?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  state?: SlotState;
  onTap: () => void;
}) {
  return (
    <button
      type="button"
      className={cx("rift-bench-row key-bare", state && `rift-bench-row--${state}`)}
      aria-pressed={state === "tapped"}
      onClick={onTap}
    >
      <span className="bench-row__role">
        <RoleIcon role={role} solid unread className="bench-row__icon" />
        <span className="bench-row__role-name">{benchPlays(order, ROLE_NAME[role])}</span>
        {mark && <span className="bench-row__mark">{mark}</span>}
      </span>{" "}
      <ShirtTile team={team} size="row" lowered={state === "lowered"} className="bench-row__tile" />
      <PlayerName team={team} id={id} name={name} className="bench-row__name" />{" "}
      {note !== undefined && <span className="bench-row__note">{note}</span>}{" "}
      {(end !== undefined || state === "swap") && <span className="bench-row__end">{state === "swap" ? <SwapMark /> : end}</span>}
    </button>
  );
}
