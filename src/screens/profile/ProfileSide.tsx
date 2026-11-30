import { CHEER_WORD, CHEERS_RECEIVED, count, GoLink, Led, RankMove, SideSection, SPONSOR_CHEER, topping, TruckHire } from "../../parts";
import { leagueGo } from "../../paths";
import type { LeagueRow, Parked } from "./fixtures";
import { cheersWeek, fromWord, WORDS } from "./words";

/** The side column: her leagues (her tier is by her name in the banner, not here: spec/08), and on Points the cheers and jeers parked on her that week. */
export function ProfileSide({ leagues, cheers }: { leagues: LeagueRow[]; cheers?: { week: number; list: Parked[] } }) {
  return (
    <>
      <SideSection title={WORDS.leagues}>
        <ul className="profile__leagues">
          {leagues.map((league) => (
            <li key={league.id}>
              <GoLink className="profile__league" go={leagueGo(league.id)}>
                <span>{league.name}</span>
                <span>
                  <b className="num">{count(league.rank)}</b> <RankMove move={league.move} />
                </span>
              </GoLink>
            </li>
          ))}
        </ul>
      </SideSection>
      {cheers && cheers.list.length > 0 && (
        <SideSection title={cheersWeek(CHEERS_RECEIVED, cheers.week)} note={cheers.list.length}>
          {cheers.list.map((cheer) => (
            <div key={cheer.kind === "sponsor" ? cheer.league.id : cheer.from} className="profile__cheer">
              <Led>{cheer.line}</Led>
              {cheer.kind === "sponsor" ? (
                <p className="profile__cheer-by quiet">
                  {SPONSOR_CHEER} <b>{topping(cheer.league.name)}</b>
                  <small className="led-hire">{cheer.sponsor}</small>
                </p>
              ) : (
                <p className="profile__cheer-by quiet">
                  {CHEER_WORD[cheer.kind]} {fromWord} <b>{cheer.from}</b>
                  <TruckHire />
                </p>
              )}
            </div>
          ))}
        </SideSection>
      )}
    </>
  );
}

