import type { BuffEffect } from "../../../convex/squads/buffs";
import { firstClick } from "../util/firstClick";
import { BUFF_STATE, cancelBuff, playBuff, playedWeek, unavailableFor, WORDS } from "../words";
import "./BuffCard.css";
import { BuffIcon } from "./BuffIcon";
import { Hint } from "./Hint";

/** Where a buff stands this week (plate.md, A buff): played in an earlier week, on this week, off while another is on, or free to play. */
export type BuffState = { kind: "available" } | { kind: "on" } | { kind: "unavailable"; /** Why, after the word: `already unlimited`. */ why?: string } | { kind: "played"; week: number };

const stateWord = (s: BuffState) => (s.kind === "played" ? playedWeek(s.week) : s.kind === "unavailable" && s.why ? unavailableFor(s.why) : BUFF_STATE[s.kind]);
/**
 * A buff's row, as FPL's chip (approved/pick-team/, What binds 11 and 17; plate.md, Parts): its icon in a small box,
 * its name (a heading) with what it does as its hover, its state under it, and a key on the quiet tint: Play when
 * available, Cancel when on this week unless it `stays` (Remake can't be undone, spec/06), none otherwise. Never a count. On a phone it is a cell: icon and name, state,
 * then the key across it.
 */
export function BuffCard({
  effect,
  name,
  does,
  state,
  onPlay,
  onCancel,
  stays = false,
}: {
  effect: BuffEffect;
  name: string;
  /** Its one line (spec/06), shown as the name's hover. */
  does: string;
  state: BuffState;
  onPlay?: () => void;
  onCancel?: () => void;
  /** Once on it can't be cancelled: no Cancel key. */
  stays?: boolean;
}) {
  const key =
    state.kind === "available" ? (
      <button type="button" className="buff-card__key" aria-label={playBuff(name)} onClick={onPlay && firstClick(onPlay)}>
        {WORDS.play}
      </button>
    ) : state.kind === "on" && !stays ? (
      <button type="button" className="buff-card__key" aria-label={cancelBuff(name)} onClick={onCancel && firstClick(onCancel)}>
        {WORDS.cancel}
      </button>
    ) : null;
  return (
    <div className={`buff-card buff-card--${state.kind}`}>
      <span className="buff-card__box">
        <BuffIcon effect={effect} className="buff-card__icon" />
      </span>
      <h3 className="buff-card__name">
        <Hint line={does}>{name}</Hint>
      </h3>
      <span className="buff-card__state">{stateWord(state)}</span>
      {key}
    </div>
  );
}
