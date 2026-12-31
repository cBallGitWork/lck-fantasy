import { CHEER_WORD, GoLink, ListRow, Panel, weekName } from "../../parts";
import { leagueGo } from "../../paths";
import type { LeagueRow, Parked } from "./fixtures";
import { countOrNone } from "./format";
import { cheersCount, ROW_ARROW, WORDS } from "./words";

/**
 * The week's cheers and jeers (What binds 9; spec/14): the count beside the head, the week at its far end. Each is a
 * plain row: `Jeer` or `Cheer` as its label, the line in bold, the sender's team name under it and never the person's
 * (spec/08). A week with none says so in one line.
 */
export function Cheers({ week, list, more = false }: { week: number; list: readonly Parked[]; more?: boolean }) {
  return (
    <Panel
      band
      title={<span className="profile__block-name">{WORDS.cheers}</span>}
      sub={list.length > 0 && <b className="profile__count num">{cheersCount(list.length, more)}</b>}
      go={weekName(week)}
      className="profile__block profile__cheers"
    >
      {list.length === 0 && <p className="profile__none">{WORDS.noCheers}</p>}
      {/* One team may send twice, and a week's list keeps its order: the row's place keys it, so both show. */}
      {list.map((cheer, place) => (
        <div key={place} className="profile__cheer">
          <span className="profile__cheer-kind caps-label">{CHEER_WORD[cheer.kind]}</span>
          <b className="profile__cheer-line">{cheer.line}</b>
          <p className="profile__cheer-by">{cheer.fromTeam}</p>
        </div>
      ))}
    </Panel>
  );
}

/**
 * The manager's other leagues (What binds 10 and 19): each a row with its name, the rank as a plain number and its
 * move; all of it opens the league's table, and on a phone it ends in the arrow. Overall is the head's line, so it is
 * left out; with no other league there is no block.
 */
export function Leagues({ leagues }: { leagues: readonly LeagueRow[] }) {
  if (leagues.length === 0) return null;
  return (
    <Panel band title={<span className="profile__block-name">{WORDS.leagues}</span>} className="profile__block profile__leagues">
      {leagues.map((league) => (
        <ListRow
          key={league.id}
          className="profile__league-row"
          name={
            <>
              <GoLink className="profile__league" go={leagueGo(league.id)}>
                {league.name}
              </GoLink>
              <span className="profile__league-to" aria-hidden="true">
                {ROW_ARROW}
              </span>
            </>
          }
          figure={<span className="num">{countOrNone(league.rank ?? undefined)}</span>}
          move={league.move}
        />
      ))}
    </Panel>
  );
}
