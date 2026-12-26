import type { ReactNode } from "react";
import { BenchStrip, EmptySlot, firstClick, formatWon, pointsOf, QuietKey, SlotRow, StarterSlot, Warning } from "../../parts";
import { BENCH_SLOTS, isBench, keyFor, LINEUP_ORDER, ROLE_NAME, RoleIcon, type PersonRole, type SquadSlot } from "../../rift";
import type { SlotHolder } from "./lineup";
import type { Fixture } from "./weekAgainst";
import { benchPlace, buyA, flexPlays, inFor, WORDS } from "./words";

/** What the squad's slots share: who holds each, the week's series, who is tapped and bought, and the keys. */
interface SquadProps {
  holders: Record<SquadSlot, SlotHolder>;
  fixtures: Record<string, Fixture[]>;
  /** The tapped player, whose slot is framed. */
  tapped: string | null;
  /** Bought and not yet confirmed. */
  isNew: (holder: SlotHolder) => boolean;
  onShow: (holder: SlotHolder) => void;
  onSell: (slot: SquadSlot) => void;
  onFill: (slot: SquadSlot) => void;
  onBack: (slot: SquadSlot) => void;
  /** The slot the list is filling. */
  inPlay: SquadSlot | null;
  /** A `Put back` refused, on its slot. */
  warned: { slot: SquadSlot; text: string } | null;
  /** Who a slot's buy is for. */
  outName: (slot: SquadSlot) => string;
}

/** The slot's icon and its name: the Flex its star with the role he plays, a bench place his own role, a starter his. */
function slotWords(slot: SquadSlot, playing: PersonRole): { icon: ReactNode; role: string } {
  const role = ROLE_NAME[playing];
  return slot === "flex" ? { icon: <RoleIcon role="flex" solid unread />, role: flexPlays(ROLE_NAME.flex, role) } : { icon: <RoleIcon role={playing} solid unread />, role };
}

/** A sold player's slot (spec/12; Craig, 17 and 18 Nov 2026): dashed and empty, one big `+`, who is going, and `Put back`. */
function SoldSlot({ slot, benchOrder, holders, onFill, onBack, inPlay }: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const { player: p } = holders[slot];
  const role = ROLE_NAME[p.role];
  return (
    <EmptySlot
      icon={slotWords(slot, p.role).icon}
      role={benchOrder !== undefined ? benchPlace(benchOrder) : slot === "flex" ? ROLE_NAME.flex : role}
      takes={slot === "flex" || isBench(slot) ? WORDS.anyRole : role}
      benchOrder={benchOrder}
      inPlay={inPlay === slot}
      sold={{ team: p.team, name: p.name, tag: WORDS.selling, back: WORDS.putBack, backLabel: keyFor(WORDS.putBack, p.name), onBack: firstClick(() => onBack(slot)), fillLabel: buyA(role) }}
      onSelect={() => onFill(slot)}
    />
  );
}

/** A slot's own id, so the page can bring it into the window. */
export const slotId = (slot: SquadSlot) => `transfers-${slot}`;

/**
 * One of the nine (approved/transfers/, What binds 2 to 4): empty and dashed while he is going; `Buying` on one coming
 * in, with who he is for. The slot the list is filling is framed. A warning about a slot is said on it.
 */
function Slot(props: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const { slot, benchOrder, holders, fixtures, tapped, isNew, onShow, onSell, warned, outName } = props;
  const holder = holders[slot];
  const p = holder.player;
  const buying = isNew(holder);
  const points = p.stats?.points ?? null;
  return (
    <div className="transfers__slot" id={slotId(slot)}>
      {holder.empty ? (
        <SoldSlot {...props} />
      ) : (
        <StarterSlot
          short
          brief
          {...slotWords(slot, p.role)}
          team={p.team}
          name={p.name}
          series={fixtures[p.team] ?? []}
          pts={points === null ? undefined : `${pointsOf(points)} ${WORDS.pts}`}
          note={buying ? inFor(outName(slot)) : undefined}
          tag={
            buying ? (
              <>
                {WORDS.buying}
                <span className="starter-slot__going-for"> {inFor(outName(slot))}</span>
              </>
            ) : undefined
          }
          figures={{ price: formatWon(p.priceWon) }}
          action={<QuietKey mark="cross" size="slot" label={keyFor(WORDS.sell, p.name)} onClick={firstClick(() => onSell(slot))} />}
          benchOrder={benchOrder}
          state={tapped === p.id ? "tapped" : undefined}
          onSelect={() => onShow(holder)}
        />
      )}
      {warned?.slot === slot && <Warning>{warned.text}</Warning>}
    </div>
  );
}

/** The seven starters, as Home draws them. */
export function Starters({ title, after, ...props }: SquadProps & { title: string; after?: ReactNode }) {
  return (
    <SlotRow title={title} after={after} className="transfers__lineup">
      {LINEUP_ORDER.map((slot) => (
        <Slot key={slot} {...props} slot={slot} />
      ))}
    </SlotRow>
  );
}

/** The bench under them: each his order, role, shirt, team and name, both series, price and `×`. */
export function Bench(props: SquadProps) {
  return (
    <BenchStrip>
      {BENCH_SLOTS.map((slot, i) => (
        <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} />
      ))}
    </BenchStrip>
  );
}
