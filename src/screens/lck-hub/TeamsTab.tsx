import type { TeamCode } from "../../fixtures/week3";
import { Cake, Crest, cx, formatWon, GoLink, NONE, SectionHead, Table, ViewToggle } from "../../parts";
import { cardGo } from "../../paths";
import { RoleIcon, ROLE_NAME } from "../../rift";
import type { Roster, TeamRosters } from "./types";
import { WORDS } from "./words";

/** A roster, its head led by its team's crest (spec/13-korean-touches.md:30). */
function RosterTable({ team, roster }: { team: TeamCode; roster: Roster }) {
  return (
    <section>
      <SectionHead className="lck-hub__title lck-hub__team" note={roster.league}>
        <Crest team={team} size="crestSmall" />
        {roster.name}
      </SectionHead>
      <Table
        own="lck-hub__roster"
        label={roster.name}
        rows={roster.members}
        rowKey={(m) => m.id}
        rowClass={(m) => cx(m.role === "coach" && "lck-hub__roster-coach", m.priceWon === undefined && "lck-hub__roster-unpriced")}
        columns={[
          {
            key: "role",
            className: "lck-hub__role quiet",
            cell: (m) => (
              <>
                <RoleIcon role={m.role} className="lck-hub__role-icon" />
                {ROLE_NAME[m.role]}
              </>
            ),
          },
          {
            key: "name",
            cell: (m) => (
              <GoLink className="lck-hub__person" go={cardGo(m.id, m.role === "coach")}>
                <b className="hover-line">{m.name}</b>
                <Cake name={m.name} />{" "}
                <small className="lck-hub__hangul quiet" lang="ko">
                  {m.hangul}
                </small>
              </GoLink>
            ),
          },
          { key: "price", figure: true, className: "lck-hub__price", cell: (m) => (m.priceWon === undefined ? NONE : formatWon(m.priceWon)) },
        ]}
      />
    </section>
  );
}

/** Teams: a team picker, then its LCK roster beside its academy (LCK CL) roster, role order, the coach last. */
export function Teams({ teams, chosen, onChoose }: { teams: TeamRosters[]; chosen: TeamCode; onChoose?: (team: TeamCode) => void }) {
  const shown = teams.find((t) => t.team === chosen);
  return (
    <div>
      <div className="lck-hub__picker">
        <ViewToggle options={teams.map((t) => t.team)} chosen={chosen} onChoose={onChoose} label={WORDS.team} />
      </div>
      {shown && (
        <div className="lck-hub__two">
          <RosterTable team={shown.team} roster={shown.lck} />
          {shown.academy && <RosterTable team={shown.team} roster={shown.academy} />}
        </div>
      )}
    </div>
  );
}
