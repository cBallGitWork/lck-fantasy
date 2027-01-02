import type { Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Cake } from "./Cake";
import { TeamCode } from "./TeamCode";

/** A player named in a row, read as his tile's plate: his team's bar and code, then his name (`T1 Faker`; plate.md, Parts), a cake after it in his birthday's week (spec/13). With `go`, his card, the row that holds him, positioned, is its link. */
export function RowPlayer({ team, id, name, go }: { team: string; id?: string; name: string; go?: Go }) {
  return (
    <>
      <TeamCode team={team} /> <b>{go ? <GoLink go={go} className="row-link hover-line">{name}</GoLink> : name}</b>
      <Cake id={id} name={name} />
    </>
  );
}
