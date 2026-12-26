import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { captainHint, DOT, Hint, HINTS, money, oneDecimal, orNone, SectionHead, StarterSlot, type SlotState } from "../../parts";
import { BENCH_SLOTS, isBench, LINEUP_ORDER, ROLE_KEYS, ROLE_NAME, RoleIcon, type SquadSlot } from "../../rift";
import type { PickPlayer } from "./fixtures";
import { isCaptain, seriesLines, type ViewProps } from "./format";
import { DOUBLE_CAPTAIN, swapIds } from "./model";
import { WORDS } from "./words";

/**
 * Where each slot stands after a tap (approved/pick-team/, What binds 5): the tapped one, those he can swap with,
 * and the rest lowered a step. Nothing changes with nobody tapped.
 */
function slotState({ data, state }: ViewProps): (id: string) => SlotState | undefined {
  const { selected } = state;
  if (!selected) return () => undefined;
  const swaps = swapIds(state.draft, selected, (id) => (data.players[id] as PickPlayer).role);
  // One who can swap with nobody, as the coach, rules nobody out: he alone is framed and nothing is lowered.
  return (id) => (id === selected ? "tapped" : swaps.has(id) ? "swap" : swaps.size > 0 ? "lowered" : undefined);
}

/** One of the nine as his slot draws him: a starter upright, a bench player on his side with his order. */
function Slot({ slot, benchOrder, stateOf, ...props }: ViewProps & { slot: SquadSlot; benchOrder?: number; stateOf: (id: string) => SlotState | undefined }) {
  const { data, state, dispatch } = props;
  const p = data.players[state.draft.slots[slot]] as PickPlayer;
  const flex = slot === "flex";
  return (
    <StarterSlot
      short
      icon={<RoleIcon role={isBench(slot) ? p.role : slot} solid unread />}
      role={
        flex ? (
          <>
            <Hint line={HINTS.flex}>{ROLE_NAME.flex}</Hint>
            {DOT}
            {ROLE_NAME[p.role]}
          </>
        ) : (
          ROLE_NAME[p.role]
        )
      }
      team={p.team}
      name={p.name}
      captain={benchOrder === undefined && isCaptain(state, p.id)}
      captainLine={captainHint(state.draft.buff === DOUBLE_CAPTAIN ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER)}
      news={p.news}
      series={seriesLines(data.series, p.team)}
      figures={{ form: orNone(p.stats?.form ?? null, oneDecimal), price: money(p.priceM) }}
      benchOrder={benchOrder}
      state={stateOf(p.id)}
      onSelect={() => dispatch({ type: "select", id: p.id })}
    />
  );
}

/** The seven starters, in the lineup's order (What binds 3): the five roles, then, a little apart, the Flex and the Coach. */
export function Starters(props: ViewProps) {
  const stateOf = slotState(props);
  const group = (name: string, slots: readonly SquadSlot[]) => (
    <div className={name}>
      {slots.map((slot) => (
        <Slot key={slot} {...props} slot={slot} stateOf={stateOf} />
      ))}
    </div>
  );
  return (
    <section className="pick-team__slots" aria-label={WORDS.starters}>
      {group("pick-team__roles", LINEUP_ORDER.slice(0, ROLE_KEYS.length))}
      {group("pick-team__apart", LINEUP_ORDER.slice(ROLE_KEYS.length))}
    </section>
  );
}

/** The bench under the starters (What binds 7): the same slot laid on its side, 1 coming on first. */
export function Bench(props: ViewProps) {
  const stateOf = slotState(props);
  return (
    <section className="pick-team__bench" aria-labelledby="pick-team-bench">
      <SectionHead band id="pick-team-bench">
        {WORDS.bench}
      </SectionHead>
      <div className="pick-team__bench-rows">
        {BENCH_SLOTS.map((slot, i) => (
          <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} stateOf={stateOf} />
        ))}
      </div>
    </section>
  );
}
