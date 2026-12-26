import { formatWon } from "../text/money";
import { cx } from "../util/cx";
import "./BankFigure.css";

/** What is left in the bank: red on the flat chip once over the budget (spec/12). */
export const BankFigure = ({ won }: { won: number }) => <b className={cx("num", won < 0 && "bank-figure--over")}>{formatWon(won)}</b>;
