import type { BuffEffect } from "../../../convex/squads/buffs";
import { firstClick } from "../util/firstClick";
import { playBuff, WORDS } from "../words";
import { buffStands, type BuffState } from "./BuffCard";
import { BuffIcon } from "./BuffIcon";
import "./BuffKey.css";

/**
 * A buff as one key (approved/transfers/, What binds 16): on the band's colour, its icon, its name and `Play`. Any
 * other week it is no key: the same box in grey, with where it stands (`Played Week 3`), or on the band's colour while
 * it is on (Limitless with when the old squad is back). It has no Cancel, as a buff played here can't be undone (spec/06).
 */
export function BuffKey({ effect, name, state, onPlay }: { effect: BuffEffect; name: string; state: BuffState; onPlay: () => void }) {
  const free = state.kind === "available";
  const inside = (
    <>
      <BuffIcon effect={effect} className="buff-key__icon" />
      <span className="buff-key__words">
        <b>{name}</b> <span className={free ? "buff-key__state hover-line" : "buff-key__state"}>{free ? WORDS.play : buffStands(state)}</span>
      </span>
    </>
  );
  if (!free) return <div className={`buff-key buff-key--${state.kind}`}>{inside}</div>;
  return (
    <button type="button" className="buff-key" aria-label={playBuff(name)} onClick={firstClick(onPlay)}>
      {inside}
    </button>
  );
}
