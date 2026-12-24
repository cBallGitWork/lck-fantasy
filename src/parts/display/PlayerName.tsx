import { cx } from "../util/cx";
import { Cake } from "./Cake";
import "./PlayerName.css";
import { TeamBar } from "./TeamBar";

/**
 * A player named in a line (plate.md, Rules 4): his team's bar, the team's code, then his name in the display face
 * (`T1 Faker`), never bare; a cake after it in his birthday's week (spec/13). The part that holds it may set its size.
 * `phoneSmall` sets him a step smaller on a phone, where a row holds several (Following's rows).
 */
export function PlayerName({ team, name, className, phoneSmall = false }: { team: string; name: string; className?: string; phoneSmall?: boolean }) {
  return (
    <span className={cx("player-name", phoneSmall && "player-name--phone-small", className)}>
      <TeamBar team={team} wide />
      <span className="player-name__team">{team}</span> <span className="player-name__name">{name}</span>
      <Cake name={name} />
    </span>
  );
}
