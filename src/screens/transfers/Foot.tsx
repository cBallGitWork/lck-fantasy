import { useId, useState, type ReactNode } from "react";
import { cx, DOT, FoldArrow, formatWon, PlayerName, QuietKey, QuietMark, SaveBar, ShirtTile, usePhone, useSnug, useWrapped, Warning } from "../../parts";
import { keyFor, RoleIcon, type PersonRole, type SquadSlot } from "../../rift";
import { Bank } from "./Money";
import type { Move } from "./plan";
import { upTo, WORDS } from "./words";

/** The most swaps the desk's foot has room to list on its one line, with no warning and on a full desk (`fit`); past them they open over it. */
const FIT = 3;

/** The most that stand open over the row in a narrower window, before they shut to their count. */
const FEW = 2;

/** One swap waiting: who goes, who comes in and into which place, each with his price, and its own undo.
 *  Each has his role before him, as any role may go for any other (spec/03). Still to fill, `Choose` stands where he will, with what is left to spend. */
function Swap({ move: { out, in: into }, needs, left, onChoose, onDrop }: { move: Move; needs?: PersonRole; left?: number; onChoose: () => void; onDrop: () => void }) {
  return (
    <li className={cx("transfers__swap on-frame", !into && "transfers__swap--open")}>
      {into ? (
        <ShirtTile team={into.team} size="row" className="transfers__swap-shirt" />
      ) : (
        <span className="transfers__swap-shirt transfers__swap-shirt--none">
          {needs ? <RoleIcon role={needs} solid unread /> : <QuietMark mark="plus" />}
        </span>
      )}
      <span className="transfers__swap-said">
        <span className="transfers__swap-side">
          <span className="transfers__swap-word">{WORDS.out}</span>
          <RoleIcon role={out.role} solid className="transfers__role" />
          <PlayerName team={out.team} id={out.id} name={out.name} className="transfers__swap-who" classes={{ name: "transfers__swap-name" }} />
          <span className="transfers__swap-price num">{formatWon(out.priceWon)}</span>
        </span>
        <span className="transfers__swap-side transfers__swap-side--in">
          <span className="transfers__swap-word">{WORDS.in}</span>
          {into ? (
            <>
              <RoleIcon role={into.role} solid className="transfers__role" />
              <PlayerName team={into.team} id={into.id} name={into.name} className="transfers__swap-who" classes={{ name: "transfers__swap-name" }} />
              <span className="transfers__swap-price num">{formatWon(into.priceWon)}</span>
            </>
          ) : (
            <span className="transfers__swap-choose">
              <button type="button" className="transfers__choose" onClick={onChoose}>
                {WORDS.choose}
              </button>
              {left !== undefined && <span className="num">{upTo(formatWon(left))}</span>}
            </span>
          )}
        </span>
      </span>
      <QuietKey mark="back" className="transfers__swap-undo" label={keyFor(WORDS.putBack, out.name)} onClick={onDrop} />
    </li>
  );
}

/**
 * The foot of the window (approved/transfers/, What binds 6 and 7): the key for the next thing to do, every swap
 * waiting on a plate of its own beside the words that they are not confirmed, then Reset. Over the budget is said beside the key, and in its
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
  needsOf,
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
  /** The role a slot still to fill has to take, if only one will do. */
  needsOf: (slot: SquadSlot) => PersonRole | undefined;
  onChoose: (slot: SquadSlot) => void;
  /** One swap undone: who came in goes, who went is back. */
  onDrop: (slot: SquadSlot) => void;
  /** The filled key. */
  children: ReactNode;
}) {
  const phone = usePhone();
  const wrapped = useWrapped();
  const snug = useSnug();
  /** The manager's own tap; before one, open while they are few, so who goes where is read without it. */
  const [chosen, setOpen] = useState<boolean>();
  const open = chosen ?? draft.length <= FEW;
  const swapsId = useId();
  const toFill = draft.filter((m) => m.in === null).length;
  /** What the last one to buy can cost: with two to buy it is shared, so neither says it. */
  const left = toFill === 1 && bank !== null && bank >= 0 ? bank : undefined;
  /** The budget's warning beside the key takes a swap's room, and so does a smaller desk. */
  const fit = FIT - (over === undefined ? 0 : 1) - (snug ? 1 : 0);
  const shuts = wrapped || draft.length > fit;
  const swaps = (
    <ul className={cx("transfers__swaps", !shuts && draft.length > 1 && draft.length === fit && "transfers__swaps--full")}>
      {draft.map((m) => (
        <Swap
          key={m.out.slot}
          move={m}
          needs={m.in === null ? needsOf(m.out.slot) : undefined}
          left={left}
          onChoose={() => {
            setOpen(undefined);
            onChoose(m.out.slot);
          }}
          onDrop={() => onDrop(m.out.slot)}
        />
      ))}
    </ul>
  );
  /** Over the budget with nobody left to buy. Half way through a deal the phone keeps its key for the next buy, the bank red over it. */
  const overDone = over !== undefined && toFill === 0;
  return (
    <SaveBar
      label={WORDS.saveLabel}
      over={tapped}
      apart={reset}
      count={over !== undefined && (!phone || overDone) ? <Warning>{over}</Warning> : idle}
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
      {phone && overDone ? undefined : children}
    </SaveBar>
  );
}
