import { BENCH_SLOTS, BenchBar, BenchTile, LINEUP_ORDER, RIFT_SLOTS, Rift, Tile } from "../../rift";
import type { PickPlayer } from "./fixtures";
import { fixtureLine, isCaptain, type ViewProps } from "./format";
import { swapIds } from "./model";

/**
 * Who the tapped player can swap with, lit; the rest dim (FPL's one-tap swap). Nothing changes when he can swap
 * with nobody, as the coach.
 */
function swapState({ data, state }: ViewProps): (id: string) => "fit" | "dim" | undefined {
  const lit = state.selected ? swapIds(state.draft, state.selected, (id) => (data.players[id] as PickPlayer).role) : new Set<string>();
  return (id) => (lit.size === 0 || id === state.selected ? undefined : lit.has(id) ? "fit" : "dim");
}

/** Rift view (spec/12; Craig, 24 Dec 2026): the seven starters on the Rift, each lane holding one. */
export function RiftBoard(props: ViewProps) {
  const { data, state, dispatch } = props;
  const swap = swapState(props);
  return (
    <div className="pick-team__rift">
      <Rift fillNarrow>
        {LINEUP_ORDER.map((slot) => {
          const p = data.players[state.draft.slots[slot]] as PickPlayer;
          return (
            <Tile
              key={slot}
              slot={slot}
              name={p.name}
              team={p.team}
              at={RIFT_SLOTS[slot]}
              mark={isCaptain(state, p.id) ? "C" : undefined}
              markInside
              line={fixtureLine(data.series, p.team)}
              flag={p.news?.flag}
              selected={p.id === state.selected}
              state={swap(p.id)}
              onSelect={() => dispatch({ type: "select", id: p.id })}
            />
          );
        })}
      </Rift>
    </div>
  );
}

/** Rift view's bench: the Rift's own tiles on its green, lit when the tapped player can swap with one; tap one then the other to swap their order. */
export function RiftBench(props: ViewProps) {
  const { data, state, dispatch } = props;
  const swap = swapState(props);
  return (
    <BenchBar className="pick-team__rift-bench">
      {BENCH_SLOTS.map((slot, i) => {
        const p = data.players[state.draft.slots[slot]] as PickPlayer;
        return (
          <BenchTile
            key={slot}
            order={i + 1}
            role={p.role}
            name={p.name}
            team={p.team}
            line={fixtureLine(data.series, p.team)}
            state={swap(p.id)}
            selected={p.id === state.selected}
            onSelect={() => dispatch({ type: "select", id: p.id })}
          />
        );
      })}
    </BenchBar>
  );
}
