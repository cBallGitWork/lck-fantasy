import type { ReactNode } from "react";
import { BenchStrip, cx, EmptySlot, firstClick, formatWon, pointsOf, QuietKey, SlotRow, StarterSlot, Warning } from "../../parts";
import { BENCH_SLOTS, keyFor, LINEUP_ORDER, PhoneWeeks, RatedWeeks, ROLE_NAME, slotWords, type SquadSlot, type WeeksAhead } from "../../rift";
import { slotId, type SquadProps } from "./squadSlot";
import { benchPlace, buyA, inFor, needed, WORDS } from "./words";

/** A sold player's slot (spec/12; Craig, 17 and 18 Nov 2026): dashed and empty, one big `+`, who is going, and `Put back`. */
function SoldSlot({ slot, benchOrder, holders, onFill, onBack, inPlay, needsOf }: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const { player: p } = holders[slot];
  const role = ROLE_NAME[p.role];
  const needs = needsOf(slot);
  return (
    <EmptySlot
      icon={slotWords(slot, p.role).icon}
      role={benchOrder !== undefined ? benchPlace(benchOrder) : slot === "flex" ? ROLE_NAME.flex : role}
      takes={needs ? ROLE_NAME[needs] : WORDS.anyRole}
      benchOrder={benchOrder}
      inPlay={inPlay === slot}
      sold={{ id: p.id, team: p.team, name: p.name, tag: WORDS.selling, back: WORDS.putBack, backLabel: keyFor(WORDS.putBack, p.name), onBack: firstClick(() => onBack(slot)), fillLabel: buyA(needed(needs)) }}
      onSelect={() => onFill(slot)}
    />
  );
}

/**
 * One of the nine (approved/transfers/, What binds 2 to 4): empty and dashed while he is going; `Buying` on one coming
 * in, with who he is for. The slot the list is filling is framed. A warning about a slot is said on it.
 */
function Slot(props: SquadProps & { slot: SquadSlot; benchOrder?: number; ahead?: WeeksAhead }) {
  const { slot, benchOrder, ahead, holders, fixtures, tapped, isNew, onShow, onSell, warned, outName } = props;
  const holder = holders[slot];
  const p = holder.player;
  const buying = isNew(holder);
  const points = p.stats?.points ?? null;
  return (
    <div className={cx("transfers__slot", buying && "transfers__slot--fresh on-frame", buying && tapped === p.id && "transfers__slot--fresh-tapped")} id={slotId(slot)}>
      {holder.empty ? (
        <SoldSlot {...props} />
      ) : (
        <StarterSlot
          short
          brief
          {...slotWords(slot, p.role)}
          team={p.team}
          id={p.id}
          name={p.name}
          news={p.news}
          series={fixtures[p.team] ?? []}
          weeks={ahead && <RatedWeeks team={p.team} series={fixtures} ahead={ahead} />}
          pts={points === null ? undefined : `${pointsOf(points)} ${WORDS.pts}`}
          note={buying ? inFor(outName(slot)) : undefined}
          tag={buying ? WORDS.buying : undefined}
          figures={{ price: formatWon(p.priceWon) }}
          action={<QuietKey mark="cross" size="slot" label={keyFor(WORDS.sell, p.name)} onClick={firstClick(() => onSell(slot))} />}
          benchOrder={benchOrder}
          state={tapped === p.id ? "tapped" : undefined}
          onSelect={() => onShow(holder)}
        />
      )}
      {warned?.slot === slot && <Warning className="transfers__slot-warned">{warned.text}</Warning>}
    </div>
  );
}

/** The squad on a phone: the seven starters, then the bench, as Home draws them. */
export function PhoneSquad({ title, after, tool, week, ...props }: SquadProps & { title: string; week: string; ahead?: WeeksAhead; tool?: ReactNode; after?: ReactNode }) {
  return (
    <>
      <SlotRow title={title} after={after}>
        <PhoneWeeks week={week} ahead={props.ahead} tool={tool} />
        {LINEUP_ORDER.map((slot) => (
          <Slot key={slot} {...props} slot={slot} />
        ))}
      </SlotRow>
      <BenchStrip>
        {BENCH_SLOTS.map((slot, i) => (
          <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} />
        ))}
      </BenchStrip>
    </>
  );
}
