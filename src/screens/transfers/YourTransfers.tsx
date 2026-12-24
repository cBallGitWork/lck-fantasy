import { cx, formatWon, hitPts, NONE } from "../../parts";
import { MoveLine } from "./Confirmed";
import type { ListPlayer, Move } from "./plan";
import { WORDS } from "./words";

/** A side of a draft row: his team, his name and his price. */
const side = (p: ListPlayer) => ({ team: p.team, name: p.name, price: formatWon(p.priceWon) });

/**
 * The money, over the squad (approved/transfers/, What binds 4): Bank, Free transfers and Cost as three big figures,
 * all ink. Over the budget the bank is red on the flat chip (spec/12).
 */
export function Money({ bank, free, hit }: { /** Null with the budget off. */ bank: number | null; /** The count, or `Unlimited`. */ free: number | string; hit: number }) {
  return (
    <dl className="transfers__money" aria-label={WORDS.money}>
      <div>
        <dt>{WORDS.bank}</dt>
        <dd className={cx("num", bank !== null && bank < 0 && "transfers__money-over")}>{bank === null ? NONE : formatWon(bank)}</dd>
      </div>
      <div>
        <dt>{WORDS.freeTransfers}</dt>
        <dd className="num">{free}</dd>
      </div>
      <div>
        <dt>{WORDS.cost}</dt>
        <dd className="num">{hit > 0 ? hitPts(hit) : hit}</dd>
      </div>
    </dl>
  );
}

/**
 * Your transfers, in the band under the squad (What binds 4): the draft's rows, out → in with each price
 * (`DK Siwoo ₩11.5m → —`), and the hit a row past the free ones takes. Nothing while there is no draft: the save
 * bar says No changes.
 */
export function YourTransfers({ draft }: { /** Each sold slot: who went out, who came in (none yet), and what it costs. */ draft: (Move & { hit: number })[] }) {
  if (draft.length === 0) return null;
  return (
    <section className="transfers__yours" aria-labelledby="transfers-yours">
      <h2 className="transfers__label" id="transfers-yours">
        {WORDS.yourTransfers}
      </h2>
      <ul className="transfers__draft">
        {draft.map((m) => (
          <li key={m.out.slot}>
            <MoveLine out={side(m.out)} into={m.in && side(m.in)} />
            {m.in && m.hit > 0 && <b className="num">{hitPts(m.hit)}</b>}
          </li>
        ))}
      </ul>
    </section>
  );
}
