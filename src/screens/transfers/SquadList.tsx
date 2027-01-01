import type { ReactNode } from "react";
import { BENCH_SLOTS, HeldRow, keyFor, LINEUP_ORDER, RatedWeeks, SoldRow, SquadTable, type SquadSlot, type WeeksAhead } from "../../rift";
import { slotId, type SquadProps } from "./squadSlot";
import { buyA, inFor, needed, WORDS } from "./words";

/** The squad on a desk (approved/transfers/, What binds 1 to 4): each a row, one sold his dashed row, one just bought saying who he is for, a tapped one's card under him. */
export function SquadList({ title, after, week, ahead, holders, fixtures, tapped, isNew, onShow, onSell, onFill, onBack, cardOf, inPlay, warned, outName, needsOf }: SquadProps & { title: string; after?: ReactNode; week: string; ahead?: WeeksAhead }) {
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
          fillLabel={buyA(needed(needsOf(slot)))}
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
        news={p.news}
        series={fixtures[p.team] ?? []}
        rated={ahead && <RatedWeeks team={p.team} series={fixtures} ahead={ahead} />}
        chip={isNew(holder) ? `${WORDS.buying} ${inFor(outName(slot))}` : undefined}
        shown={shown}
        fresh={isNew(holder)}
        onShow={() => onShow(holder)}
        removeLabel={keyFor(WORDS.sell, p.name)}
        onRemove={() => onSell(slot)}
      >
        {shown && cardOf(holder)}
      </HeldRow>
    );
  };
  return (
    <SquadTable title={title} after={after} weeks={[week, ...(ahead?.weeks.map((w) => w.head) ?? [])]} priceHead={WORDS.sellsFor} className="transfers__squad">
      {LINEUP_ORDER.map((slot) => row(slot))}
      {BENCH_SLOTS.map((slot, i) => row(slot, i + 1))}
    </SquadTable>
  );
}
