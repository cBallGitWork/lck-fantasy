import { TeamBar } from "./TeamBar";

/** A team's bar and code, `▮T1`, wherever a row names a team. `wide` is Transfers' 6px bar (plate.md, A team's colour). */
export function TeamCode({ team, wide }: { team: string; wide?: boolean }) {
  return (
    <>
      <TeamBar team={team} wide={wide} />
      {team}
    </>
  );
}
