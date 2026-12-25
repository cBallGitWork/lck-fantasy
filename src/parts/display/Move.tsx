// A price's move and a rank's move, drawn by base.css's `rise`, `fall`, `rank-up`, `rank-down` and `rank-held`.
// The ▲ and ▼ are CSS, so each move also names itself in words for a screen reader (`down 1`).
import { cx } from "../util/cx";
import { count, NONE, oneDecimal } from "../text/figures";
import { money as moneyOf } from "../text/money";
import { moveWay, moveWords } from "../words";

/** A price move's mark alone, ▲ in `--up` or ▼ in `--down`, said `up` or `down`; nothing when it held. */
export function MoveMark({ money }: { money: number }) {
  if (money === 0) return null;
  return <span className={money > 0 ? "rise" : "fall"} role="img" aria-label={moveWay(money > 0)} />;
}

/** A price's move in m: ▲ or ▼ and the amount to one decimal, or written as money (`₩0.2m`) with `asMoney`; nothing when it held. */
export function PriceMove({ money, asMoney = false, className }: { money: number; asMoney?: boolean; className?: string }) {
  if (money === 0) return null;
  const amount = Math.abs(money);
  const figure = asMoney ? moneyOf(amount) : oneDecimal(amount);
  return (
    <span className={cx(money > 0 ? "rise" : "fall", className)} role="img" aria-label={moveWords(money > 0, figure)}>
      {figure}
    </span>
  );
}

/** A rank's move in `--ink`, never gold: ▲ or ▼ and the places; `—` in mid grey when it held or has none yet. `className` is its holder's own class. */
export function RankMove({ move, className }: { move: number | null | undefined; className?: string }) {
  if (!move) return <span className={cx("rank-held", className)}>{NONE}</span>;
  const figure = count(Math.abs(move));
  return (
    <span className={cx(move < 0 ? "rank-down" : "rank-up", className)} role="img" aria-label={moveWords(move > 0, figure)}>
      {figure}
    </span>
  );
}
