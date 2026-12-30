import type { ReactNode } from "react";
import { AutoSubMark, BenchStrip, CaptainMark, captainHint, captainSum, cx, DOT, Hint, HINTS, LiveMark, pointsOrNone, seriesResult, SlotRow, StarterSlot, type OpponentSeries } from "../../parts";
import { BENCH_SLOTS, ROLE_NAME, RoleIcon, SquadTable, WeekRow, type SquadSlot } from "../../rift";
import { RowWeek } from "./PointsCard";
import "./PointsTeam.css";
import type { PointsPlayer, PointsStarter } from "./types";
import { WORDS } from "./words";

/** Points that don't count, a bench player's with no auto-sub, are quiet. */
const totalOf = (p: PointsPlayer) => <span className={p.counts ? "num" : "points__off num"}>{pointsOrNone(p.points)}</span>;

/** How a series ended, from his side: `W 2–1`; live, the score so far; to come, its time. */
const endOf = (s: PointsPlayer["series"][number]) => (s.state === "next" ? s.local : seriesResult(s.score, s.state === "live"));

/** A Captain's points before the multiplier, and the multiplier: `17 × 1.5`. */
const sumOf = (p: PointsPlayer & Partial<PointsStarter>) => p.captain && p.points !== undefined && captainSum(p.captain.before, p.captain.by);

/** At the end of the role's line on a phone: a Captain's sum, and `Live`. */
const cornerOf = (p: PointsPlayer) => {
  const sum = sumOf(p);
  const live = p.series.some((s) => s.state === "live");
  return (sum || live) && (
    <>
      {sum && <span className="num">{sum}</span>}
      {live && <LiveMark bare />}
    </>
  );
};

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
    total: totalOf(p),
    corner: cornerOf(p),
    ...(p.satOut ? { note: WORDS.didntPlay } : { series: p.series.map((s) => ({ day: s.day, opponent: s.opponent, end: endOf(s) })) }),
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

/** Rift view's bench on a phone (What binds 22): List view's rows, the tapped one framed, his week under the Rift and not under his row. */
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

/** His week as his row says it: each series its day and opponent, then how it ended, `Live` after a live one's score. */
const weekOf = ({ series }: PointsPlayer): OpponentSeries[] =>
  series.map((s) => ({
    day: s.day,
    opponent: s.opponent,
    end: (
      <>
        <span className="num">{endOf(s)}</span>
        {s.state === "live" && <LiveMark bare />}
      </>
    ),
  }));

/** List view on a desk: the nine a row each with the week's scores beside the points they gave, as Pick Team and Transfers draw them. */
export function Squad({ title, after, starters, bench, open, shown, onOpen }: TeamProps & { title: string; after?: ReactNode; starters: readonly PointsStarter[]; bench: readonly PointsPlayer[] }) {
  const row = (p: PointsPlayer & Partial<PointsStarter>, slot: SquadSlot, benchOrder?: number) => (
    <WeekRow
      key={slot}
      slot={slot}
      benchOrder={benchOrder}
      player={{ ...p, id: p.cardId, role: p.plays ?? p.role }}
      aside={
        <>
          {p.mark === "C" && (p.captain ? <Hint onKey line={captainHint(p.captain.by)}><CaptainMark size="fact" /></Hint> : <CaptainMark size="fact" />)}
          {p.autoSub && <AutoSubMark />}
        </>
      }
      series={weekOf(p)}
      note={p.satOut ? WORDS.didntPlay : undefined}
      end={
        <>
          {sumOf(p) && <span className="squad-table__sum">{sumOf(p)}</span>}
          {totalOf(p)}
        </>
      }
      state={p.name === shown ? "tapped" : undefined}
      open={p.name === open}
      onTap={() => onOpen(p.name)}
    />
  );
  return (
    <SquadTable title={title} after={after} bare ends="points">
      {starters.map((p) => row(p, p.slot))}
      {bench.map((p, i) => row(p, BENCH_SLOTS[i]!, i + 1))}
    </SquadTable>
  );
}
