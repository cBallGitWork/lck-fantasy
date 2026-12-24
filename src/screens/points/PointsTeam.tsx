import { photoOf } from "../../fixtures/photos";
import { against, DOT, NONE, pointsOf, pointsOrNone } from "../../parts";
import { Lineup, Rift, RIFT_SLOTS, Tile } from "../../rift";
import type { PointsPlayer, PointsSeries, PointsStarter } from "./types";
import { stillToPlay, WORDS } from "./words";

/**
 * A Rift tile's band (approved/points/, What binds 2): the week's total alone; with a series still to
 * come, the total so far and that opponent (`7, v GEN`). A live series is under way, so it shows the total alone.
 */
export function TileTotal({ player }: { player: PointsPlayer }) {
  const next = player.series.find((s) => s.state === "next");
  return (
    <>
      {pointsOrNone(player.points)}
      {next && <span className="points__next">{stillToPlay(next.opponent)}</span>}
    </>
  );
}

/** Under a tile's total, every opponent of his week, played or to come: `v HLE, DK` (Craig, 24 Dec 2026); a dash where his team has none. */
export function TileOpponents({ player: { series, satOut } }: { player: PointsPlayer }) {
  if (satOut) return <>{WORDS.didntPlay}</>;
  return <>{series.length > 0 ? against(series.map((s) => s.opponent)) : NONE}</>;
}

/** Each series' points after its opponent, as a lineup card shows them: `v HLE 12 · v DK 5`; a dash for one still to come. */
export function SeriesLine({ series, satOut }: { series: PointsSeries[]; satOut: boolean }) {
  if (satOut) return <>{WORDS.didntPlay}</>;
  return (
    <>
      {series.map((s, i) => (
        <span key={s.id}>
          {i > 0 && DOT}
          {against([s.opponent])} {s.state === "next" ? NONE : pointsOf(s.points)}
        </span>
      ))}
    </>
  );
}

interface TeamProps {
  starters: PointsStarter[];
  /** The player whose card is open. */
  open?: string;
  onOpen: (name: string) => void;
}

/** Rift view: each starter in his lane, his week's total on his band and his opponents under it. */
export function PointsRift({ starters, open, onOpen }: TeamProps) {
  return (
    <Rift>
      {starters.map((p) => (
        <Tile
          key={p.slot}
          slot={p.slot}
          name={p.name}
          team={p.team}
          at={RIFT_SLOTS[p.slot]}
          mark={p.mark}
          points={<TileTotal player={p} />}
          line={<TileOpponents player={p} />}
          wholeLine
          snug
          selected={p.name === open}
          onSelect={() => onOpen(p.name)}
        />
      ))}
    </Rift>
  );
}

/** Card view: the seven as the broadcast's lineup, each with his series and his points. */
export function PointsCards({ starters, open, onOpen }: TeamProps) {
  return (
    <Lineup
      cards={starters.map((p) => ({
        slot: p.slot,
        plays: p.plays,
        name: p.name,
        team: p.team,
        photo: photoOf(p.name),
        mark: p.mark,
        next: <SeriesLine series={p.series} satOut={p.satOut} />,
        footer: <span className="points__card-points num">{pointsOrNone(p.points)}</span>,
        selected: p.name === open,
        onSelect: () => onOpen(p.name),
      }))}
    />
  );
}
