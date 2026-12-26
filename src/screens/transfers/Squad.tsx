import type { ReactNode } from "react";
import { EmptySlot, firstClick, formatWon, QuietKey, SectionHead, StarterSlot } from "../../parts";
import { BENCH_SLOTS, isBench, keyFor, LINEUP_ORDER, ROLE_KEYS, ROLE_NAME, RoleIcon, type PersonRole, type SquadSlot } from "../../rift";
import type { SlotHolder } from "./lineup";
import type { Fixture } from "./weekAgainst";
import { benchPlace, buyA, flexPlays, WORDS } from "./words";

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
}

/** The slot's icon and its name: the Flex its star with the role he plays, a bench place his own role, a starter his. */
function slotWords(slot: SquadSlot, playing: PersonRole): { icon: ReactNode; role: string } {
  const role = ROLE_NAME[playing];
  return slot === "flex" ? { icon: <RoleIcon role="flex" solid unread />, role: flexPlays(ROLE_NAME.flex, role) } : { icon: <RoleIcon role={playing} solid unread />, role };
}

/** A sold player's slot (What binds 3; spec/12): the shared empty slot, dashed, with who left it, `↺` and `+`. The Flex and a bench place take any role. */
function SoldSlot({ slot, benchOrder, holders, onFill, onBack }: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const { player: p } = holders[slot];
  const role = ROLE_NAME[p.role];
  const named = benchOrder !== undefined ? benchPlace(benchOrder) : slot === "flex" ? ROLE_NAME.flex : role;
  return (
    <EmptySlot
      icon={benchOrder === undefined ? <RoleIcon role={slot === "flex" ? "flex" : p.role} solid unread /> : undefined}
      role={named}
      takes={slot === "flex" || isBench(slot) ? WORDS.anyRole : role}
      benchOrder={benchOrder}
      sold={{ team: p.team, name: p.name, backLabel: keyFor(WORDS.restore, p.name), onBack: firstClick(() => onBack(slot)), fillLabel: buyA(role) }}
      onSelect={() => onFill(slot)}
    />
  );
}

/**
 * One of the nine (approved/transfers/, What binds 2 and 3): the shared slot with both series on one line, then his price and `×`,
 * no C and no news; a sold player's slot is the dashed one. A tap shows his card.
 */
function Slot(props: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const { slot, benchOrder, holders, fixtures, tapped, isNew, onShow, onSell } = props;
  const holder = holders[slot];
  const p = holder.player;
  if (holder.empty) return <SoldSlot {...props} />;
  return (
    <StarterSlot
      short
      brief
      {...slotWords(slot, p.role)}
      team={p.team}
      name={p.name}
      series={fixtures[p.team] ?? []}
      figures={{ price: formatWon(p.priceWon) }}
      action={<QuietKey mark="cross" size="slot" label={keyFor(WORDS.sell, p.name)} onClick={firstClick(() => onSell(slot))} />}
      benchOrder={benchOrder}
      marked={isNew(holder)}
      state={tapped === p.id ? "tapped" : undefined}
      onSelect={() => onShow(holder)}
    />
  );
}

/** The seven starters in one row, a column a slot (What binds 1): five roles, a gap, then the Flex and the Coach. */
export function Starters(props: SquadProps) {
  const group = (name: string, slots: readonly SquadSlot[]) => (
    <div className={name}>
      {slots.map((slot) => (
        <Slot key={slot} {...props} slot={slot} />
      ))}
    </div>
  );
  return (
    <section className="transfers__slots" aria-label={WORDS.starters}>
      {group("transfers__roles-row", LINEUP_ORDER.slice(0, ROLE_KEYS.length))}
      {group("transfers__apart", LINEUP_ORDER.slice(ROLE_KEYS.length))}
    </section>
  );
}

/** The bench under them, its head on a band (What binds 1): two thin rows side by side, each his order, role, shirt, team and name, both series, price and `×`. */
export function Bench(props: SquadProps) {
  return (
    <section className="transfers__bench" aria-labelledby="transfers-bench">
      <SectionHead band id="transfers-bench" className="transfers__bench-title">
        {WORDS.bench}
      </SectionHead>
      <div className="transfers__bench-rows">
        {BENCH_SLOTS.map((slot, i) => (
          <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} />
        ))}
      </div>
    </section>
  );
}
