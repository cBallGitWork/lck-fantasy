import { AutoSubMark, cx, pointsOrNone } from "../../parts";
import { RiftBenchRow } from "../../rift";
import "./PointsBench.css";
import type { PointsPlayer } from "./types";
import { WORDS } from "./words";

/**
 * A bench player's cell: his row, with his points quiet while they don't count (approved/points/, What binds 20 and 28).
 * `opens`: Slots view's row on a phone, which opens his week under itself; Rift view shows it at the page's side, or under the Rift.
 */
export function BenchCell({ player, order, tapped, onTap, opens }: { player: PointsPlayer; order: number; tapped: boolean; onTap: (name: string) => void; opens?: boolean }) {
  return (
    <RiftBenchRow
      order={order}
      role={player.role}
      team={player.team}
      id={player.cardId}
      name={player.name}
      mark={player.autoSub && <AutoSubMark />}
      note={player.satOut ? WORDS.didntPlay : undefined}
      end={<b className={cx("num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>}
      state={tapped ? "tapped" : undefined}
      opens={opens}
      onTap={() => onTap(player.name)}
    />
  );
}
