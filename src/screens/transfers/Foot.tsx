import { useId, useState, type ReactNode } from "react";
import { DOT, FoldArrow, SaveBar, usePhone, useWrapped, Warning } from "../../parts";
import type { SquadSlot } from "../../rift";
import { MoveLine } from "./Confirmed";
import { Bank } from "./Money";
import type { Move } from "./rules";
import { WORDS } from "./words";

/** The most swaps the desk's foot has room to list on its one line; past them, or on a narrower window, they open over it. */
const FIT = 3;

/**
 * The foot of the window (approved/transfers/, What binds 6 and 7): the key for the next thing to do, every swap
 * waiting under the words that they are not confirmed, then Reset. Over the budget is said beside the key, and in its
 * place on a phone. Where the swaps don't fit, a band over the row says how many, with the money, and opens on them.
 */
export function Foot({
  draft,
  bank,
  cost,
  over,
  idle,
  tapped,
  reset,
  onChoose,
  children,
}: {
  draft: Move[];
  bank: number | null;
  /** `−6 pts`, once the transfers made cost something. */
  cost?: string;
  /** Over the budget, by how much: the key is off. */
  over?: string;
  /** What stands before the key: why it is off, or the week's confirms. */
  idle?: ReactNode;
  /** A phone's row for a tapped player, in the foot's place. */
  tapped?: ReactNode;
  reset: ReactNode;
  onChoose: (slot: SquadSlot) => void;
  /** The filled key. */
  children: ReactNode;
}) {
  const phone = usePhone();
  const wrapped = useWrapped();
  const [open, setOpen] = useState(false);
  const swapsId = useId();
  const shuts = wrapped || draft.length > FIT;
  const swaps = (
    <ul className="transfers__swaps">
      {draft.map((m) => (
        <li key={m.out.slot}>
          <MoveLine
            out={m.out}
            into={m.in}
            small={!shuts}
            choose={
              <button
                type="button"
                className="transfers__choose"
                onClick={() => {
                  setOpen(false);
                  onChoose(m.out.slot);
                }}
              >
                {WORDS.choose}
              </button>
            }
          />
        </li>
      ))}
    </ul>
  );
  return (
    <SaveBar
      label={WORDS.saveLabel}
      over={tapped}
      apart={reset}
      count={over !== undefined ? <Warning>{over}</Warning> : idle}
      waiting={
        draft.length > 0 && !shuts ? (
          <>
            <b className="transfers__waiting-name">{WORDS.notConfirmed}</b>
            {swaps}
          </>
        ) : undefined
      }
      tray={
        draft.length > 0 && shuts ? (
          <>
            <div id={swapsId} hidden={!open} className="transfers__tray">
              {swaps}
            </div>
            <button type="button" className="transfers__sum key-bare" aria-expanded={open} aria-controls={swapsId} onClick={() => setOpen(!open)}>
              <b>
                {WORDS.notConfirmed}
                {DOT}
                {draft.length}
              </b>
              <FoldArrow />
              <span className="transfers__sum-money">
                {cost && <b className="num">{cost}</b>} {WORDS.bank} <Bank bank={bank} />
              </span>
            </button>
          </>
        ) : undefined
      }
    >
      {phone && over !== undefined ? undefined : children}
    </SaveBar>
  );
}
