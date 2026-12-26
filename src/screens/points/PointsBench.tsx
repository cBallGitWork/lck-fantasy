import { AutoSubMark, cx, PlayerName, pointsOrNone, ShirtTile } from "../../parts";
import { ROLE_NAME, RoleIcon } from "../../rift";
import "./PointsBench.css";
import type { PointsPlayer } from "./types";
import { WORDS } from "./words";

/**
 * A bench player's cell: his order, shirt, role, name and points, quiet while they don't count (approved/points/, What
 * binds 20 and 28). Rift view's two stand side by side under their band; on a phone each is a row, in both views.
 * `opens`: Slots view's row on a phone, which opens his week under itself; Rift view shows it beside the Rift.
 */
export function BenchCell({ player, order, tapped, onTap, opens = false }: { player: PointsPlayer; order: number; tapped: boolean; onTap: (name: string) => void; opens?: boolean }) {
  return (
    <button
      type="button"
      className={cx("points__bench-cell key-bare", tapped && (opens ? "points__bench-cell--open" : "points__bench-cell--tapped"))}
      aria-pressed={opens ? undefined : tapped}
      aria-expanded={opens ? tapped : undefined}
      onClick={() => onTap(player.name)}
    >
      <b className="points__bench-order">{order}</b>{" "}
      <span className="points__bench-role">
        <RoleIcon role={player.role} solid unread className="points__bench-icon" />
        <span className="points__bench-role-name">{ROLE_NAME[player.role]}</span>
        {player.autoSub && <AutoSubMark className="points__bench-sub" />}
      </span>{" "}
      <ShirtTile team={player.team} size="row" className="points__bench-tile" />
      <PlayerName team={player.team} name={player.name} className="points__bench-name" />{" "}
      {player.satOut && <span className="points__bench-note">{WORDS.didntPlay}</span>}{" "}
      <b className={cx("points__bench-points num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>
    </button>
  );
}
