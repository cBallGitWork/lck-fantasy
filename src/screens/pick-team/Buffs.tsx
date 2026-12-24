import { BUFF_KEYS, BuffCard, MainAction, Modal, Panel, SheetKeys, type BuffState } from "../../parts";
import type { PickBuffInfo } from "./fixtures";
import type { ViewProps } from "./format";
import { buffAsk, WORDS } from "./words";

/**
 * The buffs played on Pick Team (spec/06), Bench Boost and Double Captain: each plays here, then cancels until the deadline. One a week, so while one
 * is on the rest are unavailable; one played in an earlier week says which. A panel beside the Rift on a
 * desk, and a row of tiles over it on a phone (approved/pick-team/); beside the bench under the
 * cards in Card view (1440-cards.png). Play asks first (Craig, 30 Nov 2026): a sheet names the buff and
 * what it does, and nothing changes until its Play.
 */
export function Buffs({ data, state, dispatch }: ViewProps) {
  const on = state.draft.buff;
  const stateOf = (b: PickBuffInfo): BuffState => {
    if (b.here === on) return { kind: "on" };
    if (b.playedWeek !== undefined) return { kind: "played", week: b.playedWeek };
    return on ? { kind: "unavailable" } : { kind: "available" };
  };
  const asked = data.buffs.find((b) => b.here === state.asking);
  return (
    <Panel title={WORDS.buffs} className="pick-team__buffs">
      <div className="pick-team__buff-list">
        {data.buffs.map((b) => (
          <BuffCard
            key={b.name}
            effect={b.here}
            name={b.name}
            does={b.does}
            state={stateOf(b)}
            onPlay={() => dispatch({ type: "askBuff", buff: b.here })}
            onCancel={() => dispatch({ type: "cancelBuff" })}
          />
        ))}
      </div>
      {asked && <BuffSheet buff={asked} onPlay={() => dispatch({ type: "playBuff", buff: asked.here })} onKeep={() => dispatch({ type: "keepBuffs" })} />}
    </Panel>
  );
}

/** The sheet Play opens: `Play Double Captain?`, the buff's one line, then Cancel or Play. */
function BuffSheet({ buff, onPlay, onKeep }: { buff: PickBuffInfo; onPlay: () => void; onKeep: () => void }) {
  return (
    <Modal kind="sheet" title={buffAsk(buff.name)} onClose={onKeep}>
      <p>{buff.does}</p>
      <SheetKeys onBack={onKeep} back={BUFF_KEYS.cancel}>
        <MainAction onClick={onPlay}>{BUFF_KEYS.play}</MainAction>
      </SheetKeys>
    </Modal>
  );
}
