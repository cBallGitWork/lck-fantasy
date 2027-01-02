import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { cx } from "../util/cx";
import { benchPlays } from "../words";
import { Opponents, type OpponentSeries } from "./Opponents";
import { PlayerName } from "./PlayerName";
import { ShirtTile } from "./ShirtTile";
import type { SlotState } from "./StarterSlot";
import { SwapMark } from "./SwapMark";
// Last: the row sets the shirt's size.
import "./BenchRow.css";

/**
 * A bench player's row, the one on every page but List view's (approved/home/, What binds 3; approved/points/, What binds 20 and 28;
 * approved/pick-team/, What binds 23): his shirt; his role's icon and his order by his role (`1 · Mid`) over his name; the week's
 * series as the starters', a line each with its date and crest, under his name, or beside it where the row has the width; the
 * page's figure at the `end` of his role's line, or of the row where that is one line. With `onTap` it is a key: `state` frames it, frames it with the swap mark, or lowers it a step, as a
 * slot's. On a phone he is a `StarterSlot`, a row as the starters'.
 */
export function BenchRow({
  order,
  icon,
  role,
  team,
  id,
  name,
  mark,
  series,
  note,
  end,
  beside = false,
  state,
  onTap,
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
  /** After his role: an auto-sub's, `Live`. */
  mark?: ReactNode;
  series: readonly OpponentSeries[];
  /** In his series' place: `Didn't play`. */
  note?: string;
  end?: ReactNode;
  /** His series beside his name in a wide window (Home's); without it they are under it there, as the Rift's narrow column needs. */
  beside?: boolean;
  state?: SlotState;
  onTap?: () => void;
  /** His card: the whole row is its link. */
  go?: Go;
}) {
  const cells = (
    <>
      <span className="bench-row__role">
        <span className="bench-row__icon">{icon}</span>
        <span className="bench-row__role-name">{benchPlays(order, role)}</span>
        {mark && <span className="bench-row__mark">{mark}</span>}
      </span>{" "}
      <ShirtTile team={team} size="row" lowered={state === "lowered"} className="bench-row__tile" />
      <PlayerName team={team} id={id} name={name} go={go} className="bench-row__name" />{" "}
      {note === undefined ? <Opponents crests series={series} className="bench-row__series" /> : <span className="bench-row__series">{note}</span>}
      {state === "swap" ? <span className="bench-row__swap"><SwapMark /></span> : end !== undefined && <span className="bench-row__end"> {end}</span>}
    </>
  );
  const look = cx("bench-row", onTap && "key-bare", beside && "bench-row--beside", state && `bench-row--${state}`);
  return onTap ? (
    <button type="button" className={look} aria-pressed={state === "tapped"} onClick={onTap}>
      {cells}
    </button>
  ) : (
    <div className={look}>{cells}</div>
  );
}
