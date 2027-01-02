import { AutoSubMark, cx, pointsOrNone } from "../../parts";
import { RiftBenchRow } from "../../rift";
import "./PointsBench.css";
import type { PointsPlayer } from "./types";
import { weekOf } from "./weekOf";
import { WORDS } from "./words";

/**
 * A bench player's row beside the Rift: who he played, or `Didn't play`, and his points quiet while they don't count (approved/points/, What binds 20 and 28).
 */
export function BenchCell({ player, order, tapped, onTap }: { player: PointsPlayer; order: number; tapped: boolean; onTap: (name: string) => void }) {
  return (
    <RiftBenchRow
      order={order}
      role={player.role}
      team={player.team}
      id={player.cardId}
      name={player.name}
      mark={player.autoSub && <AutoSubMark />}
      series={weekOf(player)}
      note={player.satOut ? WORDS.didntPlay : undefined}
      end={<b className={cx("num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>}
      state={tapped ? "tapped" : undefined}
      onTap={() => onTap(player.name)}
    />
  );
}
