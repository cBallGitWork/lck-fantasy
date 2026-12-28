import { BenchStrip, BREAK_WORDS, cx, EmptySlot, SlotRow, usePhone } from "../parts";
import { RoleIcon } from "./RoleIcon";
import { BENCH_SLOTS, LINEUP_ORDER } from "./roles";
import { EmptyRow, SquadTable } from "./SquadTable";
import { benchName, ROLE_NAME } from "./words";

/**
 * The squad between the splits (approved/between-splits/, What binds 3 and 6): the seven in role order, then the
 * bench's two, in the same row and strip as a picked team's, or with `list` the front door's list on a desk (Craig, 28
 * Dec 2026). All nine are empty and none can be tapped.
 */
export function EmptySquad({ title = BREAK_WORDS.team, list = false, className }: { title?: string; list?: boolean; className?: string }) {
  const phone = usePhone();
  if (list && !phone) {
    return (
      <SquadTable bare title={title} className={className}>
        {LINEUP_ORDER.map((slot) => (
          <EmptyRow key={slot} slot={slot} />
        ))}
        {BENCH_SLOTS.map((slot, i) => (
          <EmptyRow key={slot} slot={slot} benchOrder={i + 1} />
        ))}
      </SquadTable>
    );
  }
  return (
    <div className={cx("empty-squad", className)}>
      <SlotRow title={title}>
        {LINEUP_ORDER.map((slot) => (
          <EmptySlot key={slot} icon={<RoleIcon role={slot} solid unread />} role={ROLE_NAME[slot]} takes={ROLE_NAME[slot]} />
        ))}
      </SlotRow>
      <BenchStrip>
        {BENCH_SLOTS.map((slot, i) => (
          <EmptySlot key={slot} role={benchName(i + 1)} takes={benchName(i + 1)} benchOrder={i + 1} />
        ))}
      </BenchStrip>
    </div>
  );
}
