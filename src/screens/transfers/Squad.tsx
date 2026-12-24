import type { ReactNode } from "react";
import { cx, DOT, firstClick, formatWon, PlayerName, StarterSlot } from "../../parts";
import { BENCH_SLOTS, isBench, keyFor, LINEUP_ORDER, ROLE_NAME, RoleIcon, type SquadSlot } from "../../rift";
import type { SlotHolder } from "./lineup";
import type { Fixture } from "./weekAgainst";
import { buyA, flexPlays, WORDS } from "./words";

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

/** A quiet key with one mark on it: `×` sells, `↺` puts back, `+` buys. A press on it is the key's alone, never its slot's. */
function Key({ mark, label, className, onPress }: { mark: string; label: string; className?: string; onPress: () => void }) {
  return (
    <button
      type="button"
      className={cx("transfers__key", className)}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        firstClick(onPress)(e);
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {mark}
    </button>
  );
}

/** The slot's icon and its name: the Flex its star with the role he plays, a bench place his own role, a starter his. */
function slotWords(slot: SquadSlot, holder: SlotHolder): { icon: ReactNode; role: string } {
  const role = ROLE_NAME[holder.player.role];
  if (slot === "flex") return { icon: <RoleIcon role="flex" solid unread />, role: holder.empty ? ROLE_NAME.flex : flexPlays(ROLE_NAME.flex, role) };
  return { icon: <RoleIcon role={holder.player.role} solid unread />, role };
}

/**
 * One of the nine (approved/transfers/, What binds 2 and 3): the shared slot with his price and `×` under his series,
 * no C and no news; a sold player's slot is the dashed one. A tap shows his card.
 */
function Slot({ slot, benchOrder, holders, fixtures, tapped, isNew, onShow, onSell, onFill, onBack }: SquadProps & { slot: SquadSlot; benchOrder?: number }) {
  const holder = holders[slot];
  const p = holder.player;
  const { icon, role } = slotWords(slot, holder);
  if (holder.empty) return <EmptySlot holder={holder} icon={icon} role={role} benchOrder={benchOrder} onFill={() => onFill(slot)} onBack={() => onBack(slot)} />;
  return (
    <StarterSlot
      short
      icon={icon}
      role={role}
      team={p.team}
      name={p.name}
      series={fixtures[p.team] ?? []}
      benchOrder={benchOrder}
      marked={isNew(holder)}
      state={tapped === p.id ? "tapped" : undefined}
      onSelect={() => onShow(holder)}
      foot={
        <>
          <b className="transfers__price num">{formatWon(p.priceWon)}</b>
          <Key mark="×" label={keyFor(WORDS.sell, p.name)} onPress={() => onSell(slot)} />
        </>
      }
    />
  );
}

/**
 * A sold player's slot (What binds 3; spec/12): dashed, the page's one dashed line. The slot's icon on a quiet tile,
 * what it takes (`Any role` for the Flex and the bench), who left, team then name in lowered ink, then `↺` to put him
 * back and `+` to fill it from the list. A bench row, and every row on a phone, has `+` on the tile.
 */
function EmptySlot({ holder, icon, role, benchOrder, onFill, onBack }: { holder: SlotHolder; icon: ReactNode; role: string; benchOrder?: number; onFill: () => void; onBack: () => void }) {
  const p = holder.player;
  const takes = holder.slot === "flex" || isBench(holder.slot) ? WORDS.anyRole : ROLE_NAME[p.role];
  return (
    <div className={cx("transfers__empty", benchOrder !== undefined && "transfers__empty--bench")}>
      <div className="transfers__empty-role">
        <span className="transfers__empty-icon">{icon}</span>
        <span className="transfers__empty-name">
          {benchOrder !== undefined && (
            <>
              <b className="transfers__empty-order">{benchOrder}</b>
              <span className="transfers__empty-dot">{DOT}</span>
            </>
          )}
          {role}
        </span>
      </div>
      <span className="transfers__empty-tile">{icon}</span>
      <span className="transfers__empty-takes">{takes}</span>
      <span className="transfers__empty-out">
        <PlayerName team={p.team} name={p.name} />
      </span>
      <div className="transfers__empty-keys">
        <Key mark="↺" label={keyFor(WORDS.restore, p.name)} className="transfers__empty-back" onPress={onBack} />
        <Key mark="+" label={buyA(ROLE_NAME[p.role])} className="transfers__empty-plus" onPress={onFill} />
      </div>
    </div>
  );
}

/** The seven starters in one row, a column a slot (What binds 1): five roles, a gap, then the Flex and the Coach. */
export function Starters(props: SquadProps) {
  return (
    <section className="transfers__slots" aria-label={WORDS.starters}>
      {LINEUP_ORDER.map((slot) => (
        <Slot key={slot} {...props} slot={slot} />
      ))}
    </section>
  );
}

/** The bench under them past a rule (What binds 1): two thin rows side by side, each his order, role, shirt, team and name, both series, price and `×`. */
export function Bench(props: SquadProps) {
  return (
    <section className="transfers__bench" aria-labelledby="transfers-bench">
      <h2 className="transfers__label" id="transfers-bench">
        {WORDS.bench}
      </h2>
      <div className="transfers__bench-rows">
        {BENCH_SLOTS.map((slot, i) => (
          <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} />
        ))}
      </div>
    </section>
  );
}
