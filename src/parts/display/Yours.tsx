import { WORDS } from "../words";

/**
 * Says a player is yours to a screen reader. What shows it is `.yours` on his row or his name: a left
 * bar and a lifted ground, never a dot (plate.md, Decided).
 */
export function Yours() {
  return <span className="unseen" role="img" aria-label={WORDS.yourPlayer} />;
}
