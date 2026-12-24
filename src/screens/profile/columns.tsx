import { CHEER_WORD, count, GoLink, ListRow, Panel, weekName } from "../../parts";
import { leagueGo } from "../../paths";
import type { LeagueRow, Parked } from "./fixtures";
import { WORDS } from "./words";

/**
 * The week's cheers and jeers (What binds 9; spec/14): the count beside the head, the week at its far end. Each is a
 * plain row: `Jeer` or `Cheer` as its label, the line in bold, the sender under it as team name then person. A week
 * with none says so in one line.
 */
export function Cheers({ week, list }: { week: number; list: readonly Parked[] }) {
  return (
    <Panel title={WORDS.cheers} sub={list.length > 0 && <b className="profile__count num">{list.length}</b>} go={weekName(week)} className="profile__block profile__cheers">
      {list.length === 0 && <p className="profile__none">{WORDS.noCheers}</p>}
      {list.map((cheer) => (
        <div key={`${cheer.kind} ${cheer.from}`} className="profile__cheer">
          <span className="profile__cheer-kind">{CHEER_WORD[cheer.kind]}</span>
          <b className="profile__cheer-line">{cheer.line}</b>
          <p className="profile__cheer-by">
            <b>{cheer.fromTeam}</b> <span>{cheer.from}</span>
          </p>
        </div>
      ))}
    </Panel>
  );
}

/** The manager's other leagues (What binds 10): each a row with its name, the rank as a plain number and its move; it opens the league's table. Overall is the head's line, so it is left out; with no other league there is no block. */
export function Leagues({ leagues }: { leagues: readonly LeagueRow[] }) {
  if (leagues.length === 0) return null;
  return (
    <Panel title={WORDS.leagues} className="profile__block profile__leagues">
      {leagues.map((league) => (
        <ListRow
          key={league.id}
          name={
            <GoLink className="profile__league" go={leagueGo(league.id)}>
              {league.name}
            </GoLink>
          }
          figure={<span className="num">{count(league.rank)}</span>}
          move={league.move}
        />
      ))}
    </Panel>
  );
}
