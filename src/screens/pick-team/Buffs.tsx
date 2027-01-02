import { BUFF_KEYS, BuffCard, buffOn, MainAction, Modal, PlayerName, SectionHead, SheetKeys, type BuffState, type TransferBuff } from "../../parts";
import type { PickBuffInfo, PickPlayer } from "./fixtures";
import type { ViewProps } from "./format";
import { DOUBLE_CAPTAIN, landingOf } from "./model";
import { buffAsk, WORDS } from "./words";

/**
 * Every buff (Craig, 28 Dec 2026: "unavailable chips should still show"). Double Captain plays here, then cancels until the deadline;
 * Remake and Limitless are played on Transfers (spec/06), so each says where it stands and links there. One a week, so while one
 * is on the rest are unavailable; one played in an earlier week says which. Ruled rows under the card on a
 * desk, and cells side by side on a phone (approved/pick-team/, What binds 11 and 17). Play asks first (Craig, 30 Nov 2026): a sheet names the buff and
 * what it does, Double Captain's who gets the second C (spec/04), and nothing changes until its Play; then it is `Not saved` until Save team.
 */
export function Buffs({ data, state, dispatch }: ViewProps) {
  const on = state.draft.buff;
  const stateOf = (b: PickBuffInfo): BuffState => {
    if (b.here === on) return { kind: "on", unsaved: state.saved.buff !== on };
    if (b.playedWeek !== undefined) return { kind: "played", week: b.playedWeek };
    return on ? { kind: "unavailable" } : { kind: "available" };
  };
  const playedHere = data.buffs.find((b) => b.here === on);
  // The server greys these once a buff is saved as on. This covers one just played here and not saved yet.
  const onTransfers = ({ state: stands }: TransferBuff): BuffState => (stands.kind === "available" && playedHere ? { kind: "unavailable", why: buffOn(playedHere.name) } : stands);
  const asked = data.buffs.find((b) => b.here === state.asking);
  const landing = asked?.here === DOUBLE_CAPTAIN ? landingOf(state.draft, (id) => data.players[id]?.priceM ?? 0) : undefined;
  const second = landing === undefined ? undefined : data.players[landing];
  return (
    <section className="pick-team__buffs" aria-labelledby="pick-team-buffs">
      <SectionHead band id="pick-team-buffs" className="pick-team__buffs-head">
        {WORDS.buffs}
      </SectionHead>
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
        {data.onTransfers.map((b) => (
          <BuffCard key={b.name} effect={b.effect} name={b.name} does={b.does} onTransfers state={onTransfers(b)} />
        ))}
      </div>
      {asked && <BuffSheet buff={asked} second={second} onPlay={() => dispatch({ type: "playBuff", buff: asked.here })} onKeep={() => dispatch({ type: "keepBuffs" })} />}
    </section>
  );
}

/** The sheet Play opens: `Play Double Captain?`, the buff's one line, `2nd Captain` and who gets it, that it waits for Save team, then Cancel or Play. */
function BuffSheet({ buff, second, onPlay, onKeep }: { buff: PickBuffInfo; second?: PickPlayer; onPlay: () => void; onKeep: () => void }) {
  return (
    <Modal kind="sheet" title={buffAsk(buff.name)} onClose={onKeep}>
      <p>{buff.does}</p>
      {second && (
        <>
          <p className="pick-team__second">
            <span>{WORDS.second}</span> <PlayerName team={second.team} id={second.id} name={second.name} />
          </p>
          <p>{WORDS.moveSecond}</p>
        </>
      )}
      <p>{WORDS.onceSaved}</p>
      <SheetKeys onBack={onKeep} back={BUFF_KEYS.cancel}>
        <MainAction onClick={onPlay}>{BUFF_KEYS.play}</MainAction>
      </SheetKeys>
    </Modal>
  );
}
