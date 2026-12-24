import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./ListRow.css";
import { RankMove } from "./Move";

/**
 * A ruled list row (plate.md, Parts; approved/home/, What binds 8): a name, its figure, and the figure's move on the
 * flat chip, as Home's Leagues: the league, your rank as a plain number, the places moved. A thin rule parts it from
 * the row above. The page that holds it sets its height with `className`.
 */
export function ListRow({
  name,
  figure,
  move,
  className,
}: {
  name: ReactNode;
  figure: ReactNode;
  /** Places moved: up positive, down negative; held, or none yet, is `—`. */
  move: number | null;
  className?: string;
}) {
  return (
    <div className={cx("list-row", className)}>
      <span className="list-row__name">{name}</span> <b className="list-row__figure">{figure}</b>{" "}
      <span className="list-row__move">
        <RankMove move={move} />
      </span>
    </div>
  );
}
