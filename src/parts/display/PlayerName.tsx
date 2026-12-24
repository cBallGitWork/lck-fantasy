import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { Cake } from "./Cake";
import "./PlayerName.css";
import { TeamBar } from "./TeamBar";

/**
 * A player named in a line (plate.md, Rules 4): his team's bar, the team's code, then his name in the display face
 * (`T1 Faker`), never bare; a cake after it in his birthday's week (spec/13). The part that holds it may set its size.
 * `phoneSmall` sets him a step smaller on a phone, where a row holds several (Following's rows).
 */
export function PlayerName({
  team,
  name,
  className,
  mark,
  classes,
  phoneSmall = false,
}: {
  team: string;
  name: string;
  className?: string;
  /** What stands between the bar and the code: his team's crest in a league's table. */
  mark?: ReactNode;
  /** Its holder's own classes on the bar, the code and the name, where a row sets their sizes. */
  classes?: { bar?: string; team?: string; name?: string };
  phoneSmall?: boolean;
}) {
  return (
    <span className={cx("player-name", phoneSmall && "player-name--phone-small", className)}>
      <TeamBar team={team} wide className={classes?.bar} />
      {mark}
      <span className={cx("player-name__team", classes?.team)}>{team}</span> <span className={cx("player-name__name", classes?.name)}>{name}</span>
      <Cake name={name} />
    </span>
  );
}
