import { CAPTAIN_RULE, helpGo } from "../../paths";
import { ArrowLink } from "../controls/ArrowLink";
import { cx } from "../util/cx";
import { CAPTAIN_MARK } from "../words";
import "./CaptainMark.css";

/**
 * The Captain's C, round and gold, the one round thing in the look (plate.md, Parts), said `Captain` to a screen
 * reader. `tile` on a starter's shirt tile, ringed in the keyline, and `short` on a short slot's; `fact` before Most
 * captained's word; `series` beside a role's icon in the week's series; `state` beside the word where Captain is a
 * state. `unread` where words beside it already say Captain. The part that holds it places it with `className`.
 */
export function CaptainMark({ size, unread = false, className }: { size: "tile" | "short" | "fact" | "series" | "state"; unread?: boolean; className?: string }) {
  const said = unread ? { "aria-hidden": true } : { role: "img", "aria-label": CAPTAIN_MARK.name };
  return (
    <span className={cx("captain-mark", `captain-mark--${size}`, className)} {...said}>
      {CAPTAIN_MARK.letter}
    </span>
  );
}

/**
 * Captain as a state, never a key (approved/pick-team/, What binds 9): the C, then the word. `word` where the state
 * is another Captain's, as Double Captain's second. `rule` makes the word a link to the Captain rule.
 */
export function CaptainState({ word = CAPTAIN_MARK.name, rule = false, className }: { word?: string; rule?: boolean; className?: string }) {
  return (
    <span className={cx("captain-state", className)}>
      <CaptainMark size="state" unread />
      {rule ? <ArrowLink go={helpGo(CAPTAIN_RULE)}>{word}</ArrowLink> : word}
    </span>
  );
}
