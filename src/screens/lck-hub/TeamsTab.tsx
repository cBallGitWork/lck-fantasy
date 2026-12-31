import { Crest, formatWon, NONE, SectionHead, ViewToggle } from "../../parts";
import { cardGo } from "../../paths";
import { RosterRow, RosterTable } from "../../rift";
import type { Roster, TeamRosters } from "./types";
import { WORDS } from "./words";

/** A roster: its head on the band, led by its team's crest (spec/13-korean-touches.md:30), then a row a player as every page draws him. */
function TeamRoster({ team, roster }: { team: string; roster: Roster }) {
  return (
    <section>
      <SectionHead band className="lck-hub__roster-head" note={roster.league}>
        <Crest team={team} size="crestTeamRow" />
        {roster.name}
      </SectionHead>
      <RosterTable label={roster.name}>
        {roster.members.map((m) => (
          <RosterRow key={m.id} slot={m.role} player={{ ...m, team }} price={m.priceWon === undefined ? NONE : formatWon(m.priceWon)} mine={m.mine} go={cardGo(m.id, m.role === "coach")} />
        ))}
      </RosterTable>
    </section>
  );
}

/** Teams: a team picker, then its LCK roster beside its academy (LCK CL) roster, role order, the coach last. */
export function Teams({ teams, chosen, onChoose }: { teams: TeamRosters[]; chosen: string; onChoose?: (team: string) => void }) {
  const shown = teams.find((t) => t.team === chosen);
  return (
    <div>
      <div className="lck-hub__picker">
        <ViewToggle options={teams.map((t) => t.team)} chosen={chosen} onChoose={onChoose} label={WORDS.team} filled />
      </div>
      {shown && (
        <div className="lck-hub__two">
          <TeamRoster team={shown.team} roster={shown.lck} />
          {shown.academy && <TeamRoster team={shown.team} roster={shown.academy} />}
        </div>
      )}
    </div>
  );
}
