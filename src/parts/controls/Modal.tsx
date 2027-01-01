import { useRef, type ReactNode } from "react";
import { cx } from "../util/cx";
import { firstClick } from "../util/firstClick";
import { useDialog } from "../util/useDialog";
import { CLOSE } from "../words";
import "./Modal.css";
import { OutlinedKey } from "./OutlinedKey";

/**
 * A sheet (544 wide) over a dimmed page: ✕ top right, Esc closes, the page behind
 * is inert and focus stays inside until it closes, then returns to where it was. `full` is the new look's full card
 * (approved/player-card/): a sheet 1,184 wide with a thin edge, `Close ✕` a quiet key at its top right corner; on a
 * phone the whole screen, the page behind not shown, its top row pinned with `name` at the left and Close at the right
 * (plate.md, The phone). `wide` is Compare's (approved/compare/): 1,280 wide, and a phone's top row as tall as its two
 * names need; `act`, a key beside Close in that row, on a phone only. `poster` is news over whatever page is open
 * (approved/playoffs-popup/): 1,040 wide in the middle of the window, a heavy `--ink` edge all round, its child drawing its
 * title large; the whole screen on a phone.
 */
export function Modal({
  kind,
  title,
  onClose,
  strong,
  over,
  name,
  wide,
  act,
  closeInk,
  children,
}: {
  kind: "sheet" | "full" | "poster";
  /** A full card's name in the phone's pinned top row, beside Close. */
  name?: ReactNode;
  /** A full card that is Compare's wider sheet. */
  wide?: boolean;
  /** A key in the phone's pinned top row, before Close; the page shows its own on the desk. */
  act?: ReactNode;
  /** The ✕'s colour, on a poster whose head is a colour of its own (the sign-up windows' favourite team). */
  closeInk?: string;
  /** A sheet that must stand out from the page (Transfers' confirm): a heavy `--ink` frame on `fill`. */
  strong?: boolean;
  /** A sheet that may open over another that is still up (`Leave without saving?`): it stands on top of it. */
  over?: boolean;
  /** The sheet's 20px title, and the dialog's name. */
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useDialog(shell, box, onClose);
  return (
    <div ref={shell} className={cx("modal", kind !== "sheet" && `modal--${kind}`, over && "modal--over")}>
      <div className="modal__dim" onClick={firstClick(onClose)} />
      <div ref={box} className={cx("modal__box", `modal__box--${kind}`, wide && "modal__box--wide", strong && "modal__box--strong")} role="dialog" aria-modal="true" {...(kind === "poster" && { tabIndex: -1 })} aria-label={title}>
        {kind === "full" ? (
          <div className="modal__top">
            <span className="modal__name">{name}</span>
            {act !== undefined && <span className="modal__act">{act}</span>}
            <OutlinedKey quiet onClick={onClose}>
              {CLOSE} <span aria-hidden="true">✕</span>
            </OutlinedKey>
          </div>
        ) : (
          <button type="button" className="modal__close key-bare" aria-label={CLOSE} onClick={onClose} style={closeInk ? { color: closeInk } : undefined}>
            ✕
          </button>
        )}
        {kind === "sheet" && <h2 className="modal__title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
