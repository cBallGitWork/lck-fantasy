import { cx } from "../util/cx";
import { Cake } from "./Cake";
import "./PlayerName.css";
import { TeamBar } from "./TeamBar";

/**
 * A player named in a line (plate.md, Rules 4): his team's bar, the team's code, then his name in the display face
 * (`T1 Faker`), never bare; a cake after it in his birthday's week (spec/13). The part that holds it may set its size,
 * and name its pieces (`pieces`) where it lays them out itself (Series' phone rows).
 */
export function PlayerName({ team, name, className, pieces }: { team: string; name: string; className?: string; pieces?: { bar?: string; team?: string; name?: string } }) {
  return (
    <span className={cx("player-name", className)}>
      <TeamBar team={team} wide className={pieces?.bar} />
      <span className={cx("player-name__team", pieces?.team)}>{team}</span> <span className={cx("player-name__name", pieces?.name)}>{name}</span>
      <Cake name={name} />
    </span>
  );
}
