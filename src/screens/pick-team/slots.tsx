import { BenchStrip, captainHint, DOT, Hint, HINTS, money, lineupTitle, SlotRow, StarterSlot, type SlotState } from "../../parts";
import { BENCH_SLOTS, isBench, LINEUP_ORDER, ROLE_NAME, RoleIcon, type SquadSlot } from "../../rift";
import type { PickPlayer } from "./fixtures";
import { captainMultiplier, isCaptain, seriesLines, slotState, type ViewProps } from "./format";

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
      id={p.id}
      name={p.name}
      captain={benchOrder === undefined && isCaptain(state, p.id)}
      captainLine={captainHint(captainMultiplier(state))}
      news={p.news}
      series={seriesLines(data.series, p.team)}
      figures={{ price: money(p.priceM) }}
      benchOrder={benchOrder}
      state={stateOf(p.id)}
      onSelect={() => dispatch({ type: "select", id: p.id })}
    />
  );
}

/** The seven starters, in the lineup's order, as Home draws them. */
export function Starters(props: ViewProps) {
  const stateOf = slotState(props);
  return (
    <SlotRow title={lineupTitle(props.data.weekNumber)}>
      {LINEUP_ORDER.map((slot) => (
        <Slot key={slot} {...props} slot={slot} stateOf={stateOf} />
      ))}
    </SlotRow>
  );
}

/** The two on the bench, in order: Slots view's, and Rift view's on a phone. */
export function BenchSlots(props: ViewProps) {
  const stateOf = slotState(props);
  return BENCH_SLOTS.map((slot, i) => <Slot key={slot} {...props} slot={slot} benchOrder={i + 1} stateOf={stateOf} />);
}

/** The bench under the starters (What binds 7): the same slot laid on its side, 1 coming on first. */
export const Bench = (props: ViewProps) => (
  <BenchStrip>
    <BenchSlots {...props} />
  </BenchStrip>
);
