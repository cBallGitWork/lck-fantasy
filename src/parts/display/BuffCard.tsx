import type { BuffEffect } from "../../../convex/squads/buffs";
import { PATHS, SCREEN_NAME } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { firstClick } from "../util/firstClick";
import { BUFF_STATE, cancelBuff, playBuff, playedWeek, stateAnd, WORDS } from "../words";
import "./BuffCard.css";
import { BuffIcon } from "./BuffIcon";
import { Hint } from "./Hint";

/** Where a buff stands this week (plate.md, A buff): played in an earlier week, on this week, off while another is on, or free to play. */
export type BuffState = { kind: "available" } | { kind: "on"; /** What more to say of it: `old squad back Week 5`. */ then?: string; /** Put on here and not saved yet. */ unsaved?: boolean } | { kind: "unavailable"; /** Why, after the word: `transfers already unlimited`. */ why?: string } | { kind: "played"; week: number };

/** A buff played from Transfers (spec/06), there and on Pick Team: its name, its icon's effect, its one line, and where it stands this week. */
export interface TransferBuff {
  name: string;
  effect: BuffEffect;
  does: string;
  state: BuffState;
  /** The week the squad saved before it is back, `Week 5`: Limitless's, but in a split's last week. */
  back?: string;
}

/** Greyed: played already, or not this week. */
export const buffIsOff = ({ kind }: BuffState) => kind === "played" || kind === "unavailable";

/** Where a buff stands, in words: `Available`, `Played Week 3`, `Not saved`, `Unavailable, transfers already unlimited`, `On this week, old squad back Week 5`. */
export function buffStands(state: BuffState): string {
  if (state.kind === "played") return playedWeek(state.week);
  if (state.kind === "on" && state.unsaved) return BUFF_STATE.unsaved;
  const more = state.kind === "on" ? state.then : state.kind === "unavailable" ? state.why : undefined;
  return more === undefined ? BUFF_STATE[state.kind] : stateAnd(state.kind, more);
}

/**
 * A buff's row, as FPL's chip (approved/pick-team/, What binds 11 and 17; plate.md, Parts): its icon on its own colour,
 * its name (a heading) with what it does as its hover, its state under it, and a key on the quiet tint: Play when
 * available, Cancel when on this week or not saved yet, none otherwise. Never a count. On a phone it is a cell: icon and name, state,
 * then the key across it. One played on Transfers links there while it is available, and has no Cancel, as Remake and
 * Limitless can't be undone (spec/06).
 */
export function BuffCard({
  effect,
  name,
  does,
  state,
  onTransfers = false,
  onPlay,
  onCancel,
}: {
  effect: BuffEffect;
  name: string;
  /** Its one line (spec/06), shown as the name's hover. */
  does: string;
  state: BuffState;
  /** Played on Transfers, not on this page. */
  onTransfers?: boolean;
  onPlay?: () => void;
  onCancel?: () => void;
}) {
  const key =
    onTransfers ? (
      state.kind === "available" && (
        <GoLink go={{ to: PATHS.transfers }} className="buff-card__key quiet-box">
          {SCREEN_NAME.transfers} ›
        </GoLink>
      )
    ) : state.kind === "available" ? (
      <button type="button" className="buff-card__key quiet-box" aria-label={playBuff(name)} onClick={onPlay && firstClick(onPlay)}>
        {WORDS.play}
      </button>
    ) : state.kind === "on" ? (
      <button type="button" className="buff-card__key quiet-box" aria-label={cancelBuff(name)} onClick={onCancel && firstClick(onCancel)}>
        {WORDS.cancel}
      </button>
    ) : null;
  return (
    <div className={`buff-card buff-card--${state.kind}`}>
      <BuffIcon effect={effect} off={buffIsOff(state)} className="buff-card__icon" />
      <h3 className="buff-card__name">
        <Hint line={does}>{name}</Hint>
      </h3>
      <span className="buff-card__state">{buffStands(state)}</span>
      {key}
    </div>
  );
}
