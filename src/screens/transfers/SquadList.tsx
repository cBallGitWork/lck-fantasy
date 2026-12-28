import type { ReactNode } from "react";
import { BENCH_SLOTS, HeldRow, keyFor, LINEUP_ORDER, ROLE_NAME, SoldRow, SquadTable, type SquadSlot } from "../../rift";
import { slotId, type SquadProps } from "./squadSlot";
import { buyA, inFor, WORDS } from "./words";

/** The squad on a desk (approved/transfers/, What binds 1 to 4): each a row, one sold his dashed row, one just bought saying who he is for, a tapped one's card under him. */
export function SquadList({ title, after, holders, fixtures, tapped, isNew, onShow, onSell, onFill, onBack, cardOf, inPlay, warned, outName }: SquadProps & { title: string; after?: ReactNode }) {
  const row = (slot: SquadSlot, benchOrder?: number) => {
    const holder = holders[slot];
    const p = holder.player;
    const at = { id: slotId(slot), slot, benchOrder, player: p, warned: warned?.slot === slot ? warned.text : undefined };
    if (holder.empty) {
      return (
        <SoldRow
          key={slot}
          {...at}
          chip={WORDS.selling}
          inPlay={inPlay === slot}
          fillLabel={buyA(ROLE_NAME[p.role])}
          onFill={() => onFill(slot)}
          back={WORDS.putBack}
          backLabel={keyFor(WORDS.putBack, p.name)}
          onBack={() => onBack(slot)}
        />
      );
    }
    const shown = tapped === p.id;
    return (
      <HeldRow
        key={slot}
        {...at}
        points={p.stats?.points}
        series={fixtures[p.team] ?? []}
        chip={isNew(holder) ? `${WORDS.buying} ${inFor(outName(slot))}` : undefined}
        shown={shown}
        onShow={() => onShow(holder)}
        removeLabel={keyFor(WORDS.sell, p.name)}
        onRemove={() => onSell(slot)}
      >
        {shown && cardOf(holder)}
      </HeldRow>
    );
  };
  return (
    <SquadTable title={title} after={after} className="transfers__squad">
      {LINEUP_ORDER.map((slot) => row(slot))}
      {BENCH_SLOTS.map((slot, i) => row(slot, i + 1))}
    </SquadTable>
  );
}
