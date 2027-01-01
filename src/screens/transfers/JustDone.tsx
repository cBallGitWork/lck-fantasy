import { useEffect, useRef } from "react";
import { OutlinedKey, QuietMark } from "../../parts";
import { MoveLine } from "./Confirmed";
import type { Move } from "./plan";
import { WORDS } from "./words";

/** What has just gone through: `Transfers confirmed`, its swaps and what they cost. */
export interface JustDoneFacts {
  title: string;
  moves: readonly Move[];
  cost?: string;
}

/**
 * Just confirmed, or just undone (approved/transfers/, What binds 12): over the money until the next step, with who
 * went for whom, what it cost and Undo. It comes into the window and takes focus, as the key pressed has gone.
 */
export function JustDone({ title, moves, cost, onUndo, onClose }: JustDoneFacts & { onUndo?: () => void; onClose: () => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <section ref={box} tabIndex={-1} className="transfers__done on-band" role="status">
      <svg className="transfers__done-tick" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 12.5 9.5 18 20 6.5" />
      </svg>
      <div className="transfers__done-say">
        <h2>
          {title} {cost && <small>{cost}</small>}
        </h2>
        {moves.length > 0 && (
          <ul>
            {moves.map((m) => (
              <li key={m.out.id}>
                <MoveLine out={m.out} into={m.in} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {onUndo && (
        <OutlinedKey sends className="transfers__done-undo" onClick={onUndo}>
          {WORDS.undo}
        </OutlinedKey>
      )}
      <button type="button" className="transfers__done-close key-bare" aria-label={WORDS.close} onClick={onClose}>
        <QuietMark mark="cross" />
      </button>
    </section>
  );
}
