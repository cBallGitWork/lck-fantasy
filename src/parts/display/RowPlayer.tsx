import { Cake } from "./Cake";
import { TeamCode } from "./TeamCode";

/** A player named in a row, read as his tile's plate: his team's bar and code, then his name (`T1 Faker`; plate.md, Parts), a cake after it in his birthday's week (spec/13). */
export function RowPlayer({ team, id, name }: { team: string; id?: string; name: string }) {
  return (
    <>
      <TeamCode team={team} /> <b>{name}</b>
      <Cake id={id} name={name} />
    </>
  );
}
