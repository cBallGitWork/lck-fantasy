import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { BuffEffect } from "../../../convex/squads/buffs";
import { firstClick } from "../util/firstClick";
import { onPressOutside } from "../util/pressOutside";
import { about, ALREADY_UNLIMITED, CLOSE, ONE_BUFF, playBuff, UNLIMITED_ALREADY, WORDS } from "../words";
import { buffIsOff, buffStands, type BuffState } from "./BuffCard";
import { BuffIcon } from "./BuffIcon";
import "./BuffKey.css";

/** A buff's `i`, and the box it opens under the buff: what it does. ✕, Esc or a press anywhere else shuts it, and that press does no more. */
function BuffInfo({ name, children }: { name: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  /** Shut by its own keys: focus goes to its `i` before the box, which may hold it, goes. */
  const close = () => {
    key.current?.focus();
    setOpen(false);
  };
  // The cover under the box takes a press on the page; this, one on a bar that stands over the cover.
  useEffect(() => {
    if (!open || !root.current) return;
    return onPressOutside(document, root.current, () => setOpen(false));
  }, [open]);
  return (
    <div
      ref={root}
      className="buff-key__about"
      onKeyDown={(e) => {
        if (!open || e.key !== "Escape") return;
        e.stopPropagation();
        close();
      }}
    >
      <button ref={key} type="button" className="buff-key__i key-bare" aria-label={about(name)} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">i</span>
      </button>
      {open && (
        <>
          <div className="buff-key__behind" onClick={() => setOpen(false)} />
          <div id={id} className="buff-key__info on-frame" role="group" aria-label={name}>
            <b>{name}</b>
            {children}
            <button type="button" className="buff-key__shut key-bare" aria-label={CLOSE} onClick={close}>
              ✕
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Where a buff that can't be played stands, in the one short line its key has. */
function standsShort(state: BuffState): string {
  if (state.kind === "on") return buffStands({ kind: "on" });
  if (state.kind !== "unavailable" || state.why === undefined) return buffStands(state);
  return state.why === ALREADY_UNLIMITED ? UNLIMITED_ALREADY : ONE_BUFF;
}

/**
 * A buff as one row (approved/transfers/, What binds 20): on the band's colour, its icon, its name and the one
 * line it does beside it, its `i`, and Play in the act colour. Any other week it has no Play: white while it is on, else grey, with where it
 * stands (`On this week`, `Played Week 3`, `One buff a week`). It has no Cancel, as a buff played here can't be undone (spec/06).
 */
export function BuffKey({ effect, name, line, info, state, onPlay }: { effect: BuffEffect; name: string; line: string; info: ReactNode; state: BuffState; onPlay: () => void }) {
  const free = state.kind === "available";
  return (
    <div className={`buff-key buff-key--${state.kind}`}>
      <BuffIcon effect={effect} off={buffIsOff(state)} className="buff-key__icon" />
      <span className="buff-key__words">
        <b>{name}</b> <span className="buff-key__state">{free ? line : standsShort(state)}</span>
      </span>
      <BuffInfo name={name}>{info}</BuffInfo>
      {free && (
        <button type="button" className="buff-key__play key-bare" aria-label={playBuff(name)} onClick={firstClick(onPlay)}>
          {WORDS.play}
        </button>
      )}
    </div>
  );
}
