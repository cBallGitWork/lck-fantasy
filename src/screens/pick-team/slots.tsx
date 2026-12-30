import { BenchStrip, CaptainMark, captainHint, DOT, Hint, HINTS, money, lineupTitle, NewsStrip, pointsOf, pointsOrNone, SlotRow, StarterSlot, type SlotState, weekName } from "../../parts";
import { BENCH_SLOTS, isBench, LINEUP_ORDER, LIST_WORDS, ROLE_NAME, RoleIcon, SquadTable, WeekRow, type SquadSlot } from "../../rift";
import type { PickPlayer } from "./fixtures";
import { captainMultiplier, isCaptain, seriesLines, slotState, type ViewProps } from "./format";

/** One of the nine as his slot draws him: a starter upright, a bench player on his side with his order. */
function Slot({ slot, benchOrder, stateOf, ...props }: ViewProps & { slot: SquadSlot; benchOrder?: number; stateOf: (id: string) => SlotState | undefined }) {
  const { data, state, dispatch } = props;
  const p = data.players[state.draft.slots[slot]] as PickPlayer;
  const flex = slot === "flex";
  const season = p.stats?.season ?? null;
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
      brief
      figures={{ price: money(p.priceM) }}
      pts={season === null ? undefined : `${pointsOf(season)} ${LIST_WORDS.pts}`}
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

/** The two on the bench, in order: List view's, and Rift view's on a phone. */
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

/** List view: the nine a row each, the seven then the bench in order, as Transfers and Points draw them. */
export function Squad(props: ViewProps) {
  const { data, state, dispatch } = props;
  const stateOf = slotState(props);
  const row = (slot: SquadSlot, benchOrder?: number) => {
    const p = data.players[state.draft.slots[slot]] as PickPlayer;
    return (
      <WeekRow
        key={slot}
        slot={slot}
        benchOrder={benchOrder}
        player={p}
        aside={
          <>
            {benchOrder === undefined && isCaptain(state, p.id) && <Hint onKey line={captainHint(captainMultiplier(state))}><CaptainMark size="fact" /></Hint>}
            {p.news && <NewsStrip news={p.news} className="squad-table__news" />}
          </>
        }
        series={seriesLines(data.series, p.team)}
        price={money(p.priceM)}
        points={pointsOrNone(p.stats?.season)}
        state={stateOf(p.id)}
        onTap={() => dispatch({ type: "select", id: p.id })}
      />
    );
  };
  return (
    <SquadTable title={lineupTitle(data.weekNumber)} weeks={[weekName(data.weekNumber)]} ends="price">
      {LINEUP_ORDER.map((slot) => row(slot))}
      {BENCH_SLOTS.map((slot, i) => row(slot, i + 1))}
    </SquadTable>
  );
}
