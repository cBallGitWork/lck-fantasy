import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { ROW_ARROW } from "../words";
import "./ListRow.css";
import { RankMove } from "./Move";

/**
 * A ruled list row (plate.md, Parts; approved/home/, What binds 8): a name, its figure, and the figure's move on the
 * flat chip, as Home's Leagues: the league, your rank, the places moved. A thin rule parts it from
 * the row above. The page that holds it sets its height with `className`. With `go` all of it is a link, and on a
 * phone it ends in `›`.
 */
export function ListRow({
  name,
  figure,
  move,
  className,
  go,
}: {
  name: ReactNode;
  figure: ReactNode;
  /** Places moved: up positive, down negative; held, or none yet, is `—`. */
  move: number | null;
  className?: string;
  go?: Go;
}) {
  return (
    <div className={cx("list-row", go && "list-row--goes", className)}>
      <span className="list-row__name">
        {go ? (
          <GoLink className="list-row__link row-link" go={go}>
            {name}
          </GoLink>
        ) : (
          name
        )}
      </span> <b className="list-row__figure">{figure}</b>{" "}
      <span className="list-row__move">
        <RankMove move={move} />
      </span>
      {go && (
        <span className="list-row__to" aria-hidden="true">
          {ROW_ARROW}
        </span>
      )}
    </div>
  );
}
