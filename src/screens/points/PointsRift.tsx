import { against, captainHint, NONE, SectionHead, usePhone } from "../../parts";
import { WeekRift, type SlotKey, type WeekStarter } from "../../rift";
import { BenchCell } from "./PointsBench";
import "./PointsRift.css";
import { RiftBenchSlots } from "./PointsTeam";
import type { PointsPlayer, PointsStarter } from "./types";
import { stillToPlay, WORDS } from "./words";

/** A starter as his Rift tile shows him (What binds 19, 25 and 29). */
function tileOf({ slot, team, name, points, mark, captain, series, autoSub }: PointsStarter): WeekStarter {
  const live = series.some((s) => s.state === "live");
  const next = live ? undefined : series.find((s) => s.state === "next");
  return {
    slot,
    team,
    name,
    points,
    captain: mark === "C",
    captainLine: captain && captainHint(captain.by),
    live,
    next: next && stillToPlay(next.opponent),
    against: series.length > 0 ? against(series.map((s) => s.opponent)) : NONE,
    autoSub,
  };
}

/** The bench on its band, a row a player (What binds 20 and 22). */
function RiftBench({ bench, shown, onTap }: { bench: readonly PointsPlayer[]; shown?: string; onTap: (name: string) => void }) {
  const phone = usePhone();
  return (
    <section className="points__rift-bench" aria-labelledby="points-bench">
      <SectionHead band id="points-bench" className="points__bench-band">
        {WORDS.bench}
      </SectionHead>
      <div className="points__bench-cells">
        {phone ? (
          <RiftBenchSlots bench={bench} shown={shown} onOpen={onTap} />
        ) : (
          bench.map((player, i) => <BenchCell key={player.name} player={player} order={i + 1} tapped={player.name === shown} onTap={onTap} />)
        )}
      </div>
    </section>
  );
}

/** Rift view (What binds 18 to 30): the starters on the Rift; beside it, or under it on a phone, the bench. */
export function RiftBoard({ starters, bench, tapped, onTap }: { starters: readonly PointsStarter[]; bench: readonly PointsPlayer[]; tapped?: string; onTap: (name: string) => void }) {
  const nameAt = (slot: SlotKey) => (starters.find((p) => p.slot === slot) as PointsStarter).name;
  return (
    <div className="points__board">
      <div className="points__rift">
        <WeekRift starters={starters.map(tileOf)} label={WORDS.lineup} tapped={starters.find((p) => p.name === tapped)?.slot} onTap={(slot) => onTap(nameAt(slot))} />
      </div>
      <RiftBench bench={bench} shown={tapped} onTap={onTap} />
    </div>
  );
}
