import { against, captainHint, CaptainState, cx, GoLink, LinkGo, NONE, SectionHead, usePhone } from "../../parts";
import { cardGo } from "../../paths";
import { WeekRift, type WeekStarter } from "../../rift";
import { BenchCell } from "./PointsBench";
import { CaptainsAverage, CardTotal, CardWho, type ShownPlayer, Working } from "./PointsCard";
import "./PointsRift.css";
import { Arrow, SeriesBlock } from "./PointsSeries";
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

/**
 * The tapped player's week beside the Rift (What binds 20, 27 and 28): who he is, his total, and for the Captain his
 * working, then a row with `Captain` and Full card; anyone else has Full card in his head. Then a series a block.
 * On a phone, straight under the Rift, Full card is a row across the foot (What binds 22).
 */
export function RiftWeek({ player }: { player: ShownPlayer }) {
  const phone = usePhone();
  const coach = player.role === "coach";
  const captain = player.mark === "C";
  const full = cardGo(player.cardId, coach, "points");
  const average = <CaptainsAverage captain={player.captain} />;
  return (
    <section className={cx("points__card points__card--rift", !player.counts && "points__card--off")} aria-label={`${player.team} ${player.name}`}>
      <header className="points__card-head">
        <CardWho player={player} />
        {!captain && !phone && (
          <span className="points__card-full">
            <LinkGo go={full}>{WORDS.fullCard}</LinkGo>
          </span>
        )}
        <div className="points__sum">
          <Working captain={player.captain} />
          <CardTotal player={player} />
          {!phone && average}
        </div>
      </header>
      {captain && (
        <div className="points__card-captain">
          <CaptainState />
          {phone ? average : <LinkGo go={full}>{WORDS.fullCard}</LinkGo>}
        </div>
      )}
      {player.series.map((s, i) => (
        <SeriesBlock key={s.id} s={s} coach={coach} first={i === 0} />
      ))}
      {phone && (
        <GoLink go={full} className="points__card-foot">
          {WORDS.fullCard}
          <Arrow />
        </GoLink>
      )}
    </section>
  );
}

/** The bench on its band, the two side by side; rows on a phone (What binds 20 and 22). */
function RiftBench({ bench, shown, onTap }: { bench: readonly PointsPlayer[]; shown?: string; onTap: (name: string) => void }) {
  return (
    <section className="points__rift-bench" aria-labelledby="points-bench">
      <SectionHead band id="points-bench" className="points__bench-band">
        {WORDS.bench}
      </SectionHead>
      <div className="points__bench-cells">
        {bench.map((player, i) => (
          <BenchCell key={player.name} player={player} order={i + 1} tapped={player.name === shown} onTap={onTap} />
        ))}
      </div>
    </section>
  );
}

/** Rift view (What binds 18 to 30): the starters on the Rift; beside it, or under it on a phone, the tapped player's week, then the bench. */
export function RiftBoard({ starters, bench, player, onTap }: { starters: readonly PointsStarter[]; bench: readonly PointsPlayer[]; player?: ShownPlayer; onTap: (name: string) => void }) {
  return (
    <div className="points__board">
      <div className="points__rift">
        <WeekRift starters={starters.map(tileOf)} label={WORDS.lineup} tapped={player?.name} onTap={onTap} />
      </div>
      <div className="points__beside-rift">
        {/* Keyed by player, so the next one's series arrive shut on a phone. */}
        {player && <RiftWeek key={player.name} player={player} />}
        <RiftBench bench={bench} shown={player?.name} onTap={onTap} />
      </div>
    </div>
  );
}
