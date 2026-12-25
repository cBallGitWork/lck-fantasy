import { cx, formatWon, hitPts, NONE, Panel, sum } from "../../parts";
import type { SquadSlot } from "../../rift";
import { MoveLine } from "./Confirmed";
import type { ListPlayer, Move } from "./plan";
import { andMore, WORDS } from "./words";

/** A side of a draft row: his team, his name and his price. */
const side = (p: ListPlayer) => ({ team: p.team, name: p.name, price: formatWon(p.priceWon) });

/**
 * The money, over the squad (approved/transfers/, What binds 4): Bank, Free transfers and Cost to confirm as three
 * big figures, all ink; `Cost` alone on a phone. It is what the changes waiting will cost, never what the week has
 * already. Over the budget the bank is red on the flat chip (spec/12).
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
        <dt>
          {WORDS.cost}
          <span className="transfers__to-confirm"> {WORDS.toConfirm}</span>
        </dt>
        <dd className="num">{hit > 0 ? hitPts(hit) : hit}</dd>
      </div>
    </dl>
  );
}

/** Each sold slot: who went out, who came in (none yet), and what it costs. */
type Draft = (Move & { hit: number })[];

/**
 * Your transfers, a section under the list from a narrow window down (What binds 4 and 19): the draft's rows, out → in
 * with each price (`DK Siwoo ₩11.5m → —`), and the hit a row past the free ones takes. Nothing while there is no draft:
 * the save bar says No changes.
 */
export function YourTransfers({ draft }: { draft: Draft }) {
  if (draft.length === 0) return null;
  return (
    <Panel band title={WORDS.yourTransfers} className="transfers__yours">
      <ul className="transfers__draft">
        {draft.map((m) => (
          <li key={m.out.slot}>
            <MoveLine out={side(m.out)} into={m.in && side(m.in)} />
            {m.in && m.hit > 0 && <b className="num">{hitPts(m.hit)}</b>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/**
 * The change waiting, at the save bar's right end on a desk (What binds 4): `DK Siwoo → —`, and what it costs. With
 * several, the one being filled or the last, then how many more there are and what they all cost.
 */
export function Waiting({ draft, replacing }: { draft: Draft; /** The slot the list is filling. */ replacing: SquadSlot | null }) {
  const one = draft.find((m) => m.out.slot === replacing) ?? draft.at(-1);
  if (!one) return null;
  const hit = sum(draft.map((m) => (m.in ? m.hit : 0)));
  return (
    <>
      <MoveLine out={one.out} into={one.in} />
      {draft.length > 1 && <span>{andMore(draft.length - 1)}</span>}
      {hit > 0 && <b className="num">{hitPts(hit)}</b>}
    </>
  );
}
