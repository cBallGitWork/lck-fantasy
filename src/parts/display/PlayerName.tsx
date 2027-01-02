import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { cx } from "../util/cx";
import { Cake } from "./Cake";
import "./PlayerName.css";
import { TeamBar } from "./TeamBar";

/**
 * A player named in a line (plate.md, Rules 4): his team's bar, the team's code, then his name in the display face
 * (`T1 Faker`), never bare; a cake after it in his birthday's week (spec/13). The part that holds it may set its size.
 * `phoneSmall` sets him a step smaller on a phone, where a row holds several (Following's rows).
 * `row`: in a list that turns to a phone's rows on a narrow window, he is there the code and the name with no bar,
 * as the row's tile carries his team's colour (approved/profile/, What binds 17).
 */
export function PlayerName({
  team,
  id,
  name,
  row,
  className,
  mark,
  classes,
  phoneSmall = false,
  go,
}: {
  team: string;
  /** His id, which his cake goes by (`Cake`). */
  id?: string;
  name: string;
  row?: boolean;
  className?: string;
  /** What stands between the bar and the code: his team's crest in a league's table. */
  mark?: ReactNode;
  /** Its holder's own classes on the bar, the code, the name and the cake, where a row sets their sizes or places. */
  classes?: { bar?: string; team?: string; name?: string; cake?: string };
  phoneSmall?: boolean;
  /** His card: his name is the link, and the row that holds him, positioned, all its target. */
  go?: Go;
}) {
  return (
    <span className={cx("player-name", row && "player-name--row", phoneSmall && "player-name--phone-small", className)}>
      <TeamBar team={team} wide className={classes?.bar} />
      {mark}
      <span className={cx("player-name__team", classes?.team)}>{team}</span> <span className={cx("player-name__name", classes?.name)}>{go ? <GoLink go={go} className="row-link hover-line">{name}</GoLink> : name}</span>
      <Cake id={id} name={name} className={classes?.cake} />
    </span>
  );
}
