import type { ReactNode } from "react";
import { against, AutoSubMark, BenchStrip, captainHint, cx, DOT, Hint, HINTS, LiveMark, NONE, pointsOrNone, SlotRow, StarterSlot } from "../../parts";
import { ROLE_NAME, RoleIcon } from "../../rift";
import { RowWeek } from "./PointsCard";
import "./PointsTeam.css";
import type { PointsPlayer, PointsStarter } from "./types";
import { stillToPlay, WORDS } from "./words";

/**
 * A slot's figure (approved/points/, What binds 3): the week's total; with a series still to come, the total
 * so far and that opponent (`7, v GEN`). While one is live, the total and `Live` (What binds 25). Points that don't
 * count, a bench player's with no auto-sub, are quiet.
 */
function SlotTotal({ player }: { player: PointsPlayer }) {
  const live = player.series.some((s) => s.state === "live");
  const next = live ? undefined : player.series.find((s) => s.state === "next");
  return (
    <span className={player.counts ? "num" : "points__off num"}>
      {pointsOrNone(player.points)}
      {next && <span className="points__next">{stillToPlay(next.opponent)}</span>}
      {live && (
        <>
          {" "}
          <LiveMark bare />
        </>
      )}
    </span>
  );
}

/** Under a total, every opponent of his week, played or to come: `v HLE, DK` (Craig, 24 Dec 2026); a dash where his team has none. */
const opponentsOf = ({ series }: PointsPlayer) => (series.length > 0 ? against(series.map((s) => s.opponent)) : NONE);

interface TeamProps {
  /** The player whose week a tap opened, by name: on a phone it opens under his row. */
  open?: string;
  /** The player whose week shows at the page's side: the tapped one, the Captain before any tap. */
  shown?: string;
  onOpen: (name: string) => void;
}

/** After a slot's name, on an auto-sub and on the starter he replaced (What binds 29). */
const subMark = ({ autoSub }: PointsPlayer) =>
  autoSub && (
    <>
      {" "}
      <AutoSubMark className="points__sub" />
    </>
  );

/** What a slot and a bench row share: the tap, the frame, the total over his opponents, or `Didn't play` once the week is over, and on a phone his week under his row. */
const slotOf = (p: PointsPlayer, { open, shown, onOpen }: TeamProps) =>
  ({
    short: true,
    team: p.team,
    id: p.cardId,
    name: p.name,
    total: <SlotTotal player={p} />,
    ...(p.satOut ? { note: WORDS.didntPlay } : { under: opponentsOf(p) }),
    state: p.name === shown ? "tapped" : undefined,
    opens: p.name === open ? "open" : "closed",
    onSelect: () => onOpen(p.name),
  }) as const;

/** The seven starters in one row, in role order (What binds 3 and 4): the five roles, then the Flex and the Coach; `after` stands at the right of its band. */
export function Lineup({ title, after, starters, ...team }: TeamProps & { title: string; after?: ReactNode; starters: PointsStarter[] }) {
  return (
    <SlotRow title={title} after={after}>
      {starters.map((p) => (
        <div key={p.slot} className={cx("points__slot", p.name === team.shown && "points__slot--tapped")}>
          <StarterSlot
            {...slotOf(p, team)}
            icon={<RoleIcon role={p.slot} solid unread />}
            role={
              <>
                {p.plays ? (
                  <>
                    <Hint line={HINTS.flex}>{ROLE_NAME[p.slot]}</Hint>
                    {DOT}
                    {ROLE_NAME[p.plays]}
                  </>
                ) : (
                  ROLE_NAME[p.slot]
                )}
                {subMark(p)}
              </>
            }
            captain={p.mark === "C"}
            captainLine={p.captain && captainHint(p.captain.by)}
          />
          {p.name === team.open && <RowWeek player={p} />}
        </div>
      ))}
    </SlotRow>
  );
}

/** A bench player's slot, his order by his role. */
function BenchSlot({ player: p, order, inPlace = true, ...team }: TeamProps & { player: PointsPlayer; order: number; inPlace?: boolean }) {
  const slot = slotOf(p, team);
  return <StarterSlot {...slot} opens={inPlace ? slot.opens : undefined} icon={<RoleIcon role={p.role} solid unread />} role={<>{ROLE_NAME[p.role]}{subMark(p)}</>} benchOrder={order} />;
}

/** Rift view's bench on a phone (What binds 22): Slots view's rows, the tapped one framed, his week under the Rift and not under his row. */
export const RiftBenchSlots = ({ bench, ...team }: TeamProps & { bench: readonly PointsPlayer[] }) => bench.map((p, i) => <BenchSlot key={p.name} player={p} order={i + 1} inPlace={false} {...team} />);

/** The bench, one thin row on the strip under the lineup (What binds 6): each in his order, his points at the row's end; on a phone rows as the starters', his week opening under his own (What binds 15). */
export function Bench({ bench, ...team }: TeamProps & { bench: PointsPlayer[] }) {
  return (
    <BenchStrip>
      {bench.map((p, i) => (
        <div key={p.name} className={cx("points__slot", p.name === team.shown && "points__slot--tapped")}>
          <BenchSlot player={p} order={i + 1} {...team} />
          {p.name === team.open && <RowWeek player={p} />}
        </div>
      ))}
    </BenchStrip>
  );
}
