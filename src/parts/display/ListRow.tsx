import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./ListRow.css";
import { RankMove } from "./Move";

/**
 * A ruled list row (plate.md, Parts; approved/home/, What binds 8): a name, its figure, and the figure's move on the
 * flat chip, as Home's Leagues: the league, your rank as a plain number, the places moved. A thin rule parts it from
 * the row above.
 */
export function ListRow({
  name,
  figure,
  move,
  tall = false,
}: {
  name: ReactNode;
  figure: ReactNode;
  /** Places moved: up positive, down negative; held, or none yet, is `—`. */
  move: number | null;
  /** A row of your leagues where nothing stretches it: 58 high (plate.md, rule 28; Points). */
  tall?: boolean;
}) {
  return (
    <div className={cx("list-row", tall && "list-row--tall")}>
      <span className="list-row__name">{name}</span> <b className="list-row__figure">{figure}</b>{" "}
      <span className="list-row__move">
        <RankMove move={move} />
      </span>
    </div>
  );
}
