import { Deadline, formatWon, MainAction, Modal, NONE, PlayerName } from "../../parts";
import { costLabel } from "./Confirmed";
import type { ListPlayer, Move } from "./plan";
import { WORDS } from "./words";

/** A side of a move: his team's bar, code and name, then his price. */
function Side({ p }: { p: ListPlayer }) {
  return (
    <span className="transfers__sheet-side">
      <PlayerName team={p.team} name={p.name} /> <span className="num">{formatWon(p.priceWon)}</span>
    </span>
  );
}

/**
 * The confirm sheet (approved/transfers/, What binds 13; drawn before the reskin in 1440-confirm.png): in a heavy
 * frame, one row a transfer, out → in with each price; then Free transfers used, Cost and Bank; the deadline, Back
 * and Confirm.
 */
export function ConfirmSheet({
  transfers,
  hit,
  freeUsed,
  bankFrom,
  bankTo,
  deadline,
  sending,
  onBack,
  onConfirm,
}: {
  transfers: (Move & { in: ListPlayer })[];
  hit: number;
  /** The count, or `Unlimited`. */
  freeUsed: number | string;
  /** Both null with the budget off. */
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
                <Side p={t.out} />
              </td>
              <td className="transfers__sheet-arrow">→</td>
              <td>
                <Side p={t.in} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="transfers__figs">
        <div>
          <dt>{WORDS.freeUsed}</dt>
          <dd className="num">{freeUsed}</dd>
        </div>
        <div>
          <dt>{WORDS.cost}</dt>
          <dd className="num">{costLabel(hit)}</dd>
        </div>
        <div>
          <dt>{WORDS.bank}</dt>
          <dd className="num">
            {bankFrom === null || bankTo === null ? NONE : `${formatWon(bankFrom)} → ${formatWon(bankTo)}`}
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
        <MainAction saves disabledReason={sending ? "" : undefined} onClick={onConfirm}>
          {WORDS.confirm}
        </MainAction>
      </div>
    </Modal>
  );
}
