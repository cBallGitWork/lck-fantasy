import { useId, useState, type ReactNode } from "react";
import { cx, DOT, FoldArrow, formatWon, PlayerName, QuietKey, SaveBar, ShirtTile, usePhone, useWrapped, Warning } from "../../parts";
import { keyFor, RoleIcon, type SquadSlot } from "../../rift";
import { Bank } from "./Money";
import type { Move } from "./plan";
import { WORDS } from "./words";

/** The most swaps the desk's foot has room to list on its one line; past them, or on a narrower window, they open over it. */
const FIT = 3;

/** The most that stand open over the row in a narrower window, before they shut to their count. */
const FEW = 2;

/** One swap waiting: who goes, who comes in and into which place, each with his price, and its own undo. Still to fill, `Choose` stands where he will. */
function Swap({ move: { out, in: into }, onChoose, onDrop }: { move: Move; onChoose: () => void; onDrop: () => void }) {
  return (
    <li className={cx("transfers__swap", !into && "transfers__swap--open")}>
      {into ? <ShirtTile team={into.team} size="row" className="transfers__swap-shirt" /> : <span className="transfers__swap-shirt transfers__swap-shirt--none"><RoleIcon role={out.role} solid unread /></span>}
      <span className="transfers__swap-said">
        <span className="transfers__swap-side">
          <span className="transfers__swap-word">{WORDS.out}</span>
          <PlayerName team={out.team} id={out.id} name={out.name} className="transfers__swap-out" />
          <span className="transfers__swap-price num">{formatWon(out.priceWon)}</span>
        </span>
        <span className="transfers__swap-side transfers__swap-side--in">
          <span className="transfers__swap-word">{WORDS.in}</span>
          {into ? (
            <>
              <PlayerName team={into.team} id={into.id} name={into.name} className="transfers__swap-in" />
              <span className="transfers__swap-price num">{formatWon(into.priceWon)}</span>
            </>
          ) : (
            <button type="button" className="transfers__choose" onClick={onChoose}>
              {WORDS.choose}
            </button>
          )}
        </span>
      </span>
      <QuietKey mark="back" className="transfers__swap-undo" label={keyFor(WORDS.putBack, out.name)} onClick={onDrop} />
    </li>
  );
}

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
  onDrop,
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
  /** One swap undone: who came in goes, who went is back. */
  onDrop: (slot: SquadSlot) => void;
  /** The filled key. */
  children: ReactNode;
}) {
  const phone = usePhone();
  const wrapped = useWrapped();
  /** Open while they are few, so who goes where is read without a tap. */
  const [chosen, setOpen] = useState<boolean>();
  const open = chosen ?? draft.length <= FEW;
  const swapsId = useId();
  const shuts = wrapped || draft.length > FIT;
  const swaps = (
    <ul className={cx("transfers__swaps", !shuts && draft.length === FIT && "transfers__swaps--full")}>
      {draft.map((m) => (
        <Swap
          key={m.out.slot}
          move={m}
          onChoose={() => {
            setOpen(false);
            onChoose(m.out.slot);
          }}
          onDrop={() => onDrop(m.out.slot)}
        />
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
