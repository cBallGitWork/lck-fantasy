import { captainHint, lineupTitle, SectionHead, usePhone } from "../../parts";
import { BENCH_SLOTS, RiftBenchRow, LINEUP_ORDER, WeekRift, type SquadSlot, type WeekStarter } from "../../rift";
import type { PickPlayer } from "./fixtures";
import { captainMultiplier, fixtureLine, isCaptain, seriesLines, slotState, type ViewProps } from "./format";
import { BenchSlots } from "./slots";
import { WORDS } from "./words";

/** The bench on its band, a row a player: his order, shirt, role, name and the week's opponents (What binds 23); on a phone List view's rows. */
function RiftBench(props: ViewProps) {
  const { data, state, dispatch } = props;
  const stateOf = slotState(props);
  const phone = usePhone();
  return (
    <section className="pick-team__rift-bench" aria-labelledby="pick-team-bench">
      <SectionHead band id="pick-team-bench" className="pick-team__bench-band">
        {WORDS.bench}
      </SectionHead>
      <div className="pick-team__bench-rows">
        {phone ? <BenchSlots {...props} /> : BENCH_SLOTS.map((slot, i) => {
          const p = data.players[state.draft.slots[slot]] as PickPlayer;
          return <RiftBenchRow key={slot} order={i + 1} role={p.role} team={p.team} id={p.id} name={p.name} series={seriesLines(data.series, p.team)} state={stateOf(p.id)} onTap={() => dispatch({ type: "select", id: p.id })} />;
        })}
      </div>
    </section>
  );
}

/**
 * Rift view (spec/12; approved/pick-team/, What binds 21 to 24), laid out as Points': the lineup's band, the seven
 * starters on the Rift, and beside it, or under it in a narrow window, the bench.
 */
export function RiftBoard(props: ViewProps) {
  const { data, state, dispatch } = props;
  const stateOf = slotState(props);
  const at = (slot: SquadSlot) => data.players[state.draft.slots[slot]] as PickPlayer;
  const title = lineupTitle(data.weekNumber);
  const starters = LINEUP_ORDER.map((slot): WeekStarter => {
    const p = at(slot);
    return {
      slot,
      team: p.team,
      name: p.name,
      captain: isCaptain(state, p.id),
      captainLine: captainHint(captainMultiplier(state)),
      plan: { against: fixtureLine(data.series, p.team), news: p.news, plays: slot === "flex" ? p.role : undefined, state: stateOf(p.id) },
    };
  });
  return (
    <div className="pick-team__squad">
      <SectionHead band className="pick-team__lineup-band">
        {title}
      </SectionHead>
      <div className="pick-team__board">
        <div className="pick-team__rift">
          <WeekRift starters={starters} label={title} tapped={LINEUP_ORDER.find((slot) => state.draft.slots[slot] === state.selected)} onTap={(slot) => dispatch({ type: "select", id: at(slot).id })} />
        </div>
        <RiftBench {...props} />
      </div>
    </div>
  );
}
