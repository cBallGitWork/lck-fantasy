import { Deadline, formatWon, MainAction, Modal, PlayerName } from "../../parts";
import { SideName } from "./Confirmed";
import type { ListPlayer, Move } from "./plan";
import { WORDS } from "./words";

/** A player with his role and his price. */
const priced = (p: ListPlayer) => ({ id: p.id, role: p.role, team: p.team, name: p.name, price: formatWon(p.priceWon) });

/**
 * The confirm sheet (approved/transfers/, What binds 16): in a heavy
 * frame, one row a transfer, out → in with each price; then the new Captain where one is sold, Free transfers used, Cost and Bank; the deadline, Back
 * and Confirm.
 */
export function ConfirmSheet({
  transfers,
  newCaptains,
  cost,
  freeUsed,
  bankFrom,
  bankTo,
  deadline,
  sending,
  onBack,
  onConfirm,
}: {
  transfers: (Move & { in: ListPlayer })[];
  /** Who takes the C of each Captain these sell (spec/04); none sold, none. */
  newCaptains: ListPlayer[];
  /** `−6 pts · 1 extra transfer`, or `No cost`. */
  cost: string;
  /** How many free ones these use: none in an unlimited week. */
  freeUsed: number;
  /** Both null with no budget. */
  bankFrom: number | null;
  bankTo: number | null;
  deadline: { local: string };
  /** The confirm is on its way: the key is off, so it goes once. */
  sending?: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal kind="sheet" title={WORDS.sheetTitle} onClose={onBack} strong>
      <table className="transfers__sheet-moves">
        <thead>
          <tr>
            <th>{WORDS.out}</th>
            <th aria-label={WORDS.for} />
            <th>{WORDS.in}</th>
          </tr>
        </thead>
        <tbody>
          {transfers.map((t) => (
            <tr key={t.out.slot}>
              <td>
                <SideName side={priced(t.out)} />
              </td>
              <td className="transfers__sheet-arrow">→</td>
              <td>
                <SideName side={priced(t.in)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="transfers__figs">
        {newCaptains.map((p) => (
          <div key={p.id}>
            <dt>{WORDS.newCaptain}</dt>
            <dd>
              <PlayerName team={p.team} id={p.id} name={p.name} />
            </dd>
          </div>
        ))}
        <div>
          <dt>{WORDS.freeUsed}</dt>
          <dd className="num">{freeUsed}</dd>
        </div>
        <div>
          <dt>{WORDS.cost}</dt>
          <dd className="num">{cost}</dd>
        </div>
        <div>
          <dt>{WORDS.bank}</dt>
          <dd className="num">
            {bankFrom === null || bankTo === null ? WORDS.noLimit : `${formatWon(bankFrom)} → ${formatWon(bankTo)}`}
          </dd>
        </div>
      </dl>
      <div className="transfers__sheet-keys">
        <span className="transfers__sheet-deadline">
          <Deadline local={deadline.local} />
        </span>
        <button type="button" className="transfers__back key-outlined" onClick={onBack}>
          {WORDS.back}
        </button>
        <MainAction sends disabledReason={sending ? "" : undefined} onClick={onConfirm}>
          {WORDS.confirm}
        </MainAction>
      </div>
    </Modal>
  );
}
