import type { BuffEffect } from "../../../convex/squads/buffs";
import { askBuff, BUFF_KEYS, BuffCard, BuffIcon, MainAction, Modal, SheetKeys, type BuffState } from "../../parts";
import { fromTo, weekCost, WORDS } from "./words";

/** A buff played from Transfers (spec/06): its name, its icon's effect, its one line, and where it stands this week. */
export interface TransferBuff {
  name: string;
  effect: BuffEffect;
  does: string;
  state: BuffState;
}

/**
 * The buffs Transfers plays (approved/transfers/, What binds 16 and 17), the last section of the band under the
 * squad: a row each, icon, name, state and Play; two cells side by side on a phone. Play asks first: the sheet says
 * what the buff does, what happens to a hit already confirmed this week, and that it can't be undone. None has Cancel.
 */
export function Buffs({
  buffs,
  week,
  weekHit,
  asking,
  sending,
  onAsk,
  onBack,
  onPlay,
}: {
  buffs: readonly TransferBuff[];
  /** `Week 4`. */
  week: string;
  /** The week's confirmed hits, as the page writes them (`−6 pts`), which the buff drops; none when there are none. */
  weekHit?: string;
  /** The buff whose sheet is open. */
  asking: string | null;
  sending?: boolean;
  onAsk: (name: string) => void;
  onBack: () => void;
  onPlay: (name: string) => void;
}) {
  const asked = buffs.find((b) => b.name === asking);
  return (
    <section className="transfers__buffs" aria-labelledby="transfers-buffs">
      <h2 className="transfers__label" id="transfers-buffs">
        {WORDS.buffs}
      </h2>
      <div className="transfers__buff-list">
        {buffs.map((b) => (
          <BuffCard stays key={b.name} effect={b.effect} name={b.name} does={b.does} state={b.state} onPlay={() => onAsk(b.name)} />
        ))}
      </div>
      {asked && (
        <Modal kind="sheet" title={askBuff(asked.name)} onClose={onBack}>
          <p className="transfers__ask-does">
            <BuffIcon effect={asked.effect} className="transfers__ask-icon" />
            {asked.does}
          </p>
          {weekHit !== undefined && (
            <dl className="transfers__figs">
              <div>
                <dt>{weekCost(week)}</dt>
                <dd className="num">{fromTo(weekHit, 0)}</dd>
              </div>
            </dl>
          )}
          <p className="transfers__ask-warn">{WORDS.noUndo}</p>
          <SheetKeys onBack={onBack}>
            <MainAction disabledReason={sending ? "" : undefined} onClick={() => onPlay(asked.name)}>
              {BUFF_KEYS.play}
            </MainAction>
          </SheetKeys>
        </Modal>
      )}
    </section>
  );
}
