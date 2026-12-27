import { cx, formatWon, hitPts } from "../../parts";
import { WORDS } from "./words";

/** The bank as the page shows it: red on the flat chip over the budget (spec/12), `No limit` with no budget. */
export const Bank = ({ bank }: { /** Null with no budget. */ bank: number | null }) => (
  <b className={cx("num", bank !== null && bank < 0 && "transfers__over")}>{bank === null ? WORDS.noLimit : formatWon(bank)}</b>
);

/**
 * The money, over the squad (approved/transfers/, What binds 5): Bank, Free transfers and Cost to confirm as three
 * big figures; `Cost` alone on a phone. It is what the changes waiting will cost, never what the week has already.
 */
export function Money({ bank, free, hit }: { bank: number | null; /** The count, or `Unlimited`. */ free: number | string; hit: number }) {
  return (
    <dl className="transfers__money" aria-label={WORDS.money}>
      <div>
        <dt>{WORDS.bank}</dt>
        <dd>
          <Bank bank={bank} />
        </dd>
      </div>
      <div>
        <dt>{WORDS.freeTransfers}</dt>
        <dd className="num">{free}</dd>
      </div>
      <div>
        <dt>
          {WORDS.cost}
          <span className="transfers__to-confirm"> {WORDS.toConfirm}</span>
        </dt>
        <dd className={cx("num", hit > 0 && "transfers__money-hit")}>{hit > 0 ? hitPts(hit) : hit}</dd>
      </div>
    </dl>
  );
}
