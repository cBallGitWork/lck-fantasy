import { cx, DOT, gameNo, GoLink, LinkGo, MeDot, NONE, outcome, SectionHead, signed, Tag, TeamCode } from "../../parts";
import { cardGo, type Go } from "../../paths";
import { birthdayIn } from "../../fixtures/weeks";
import { Cake, RoleIcon, ROLE_NAME, type IconKey } from "../../rift";
import type { CoachLine, Game, Person, PlayerLine, Roster, TeamSheet } from "./types";
import { subRole, WORDS } from "./words";

/** The coach's series result as the picture draws it: `W +3`, `L −1`. */
const resultLabel = (points: number) => `${outcome(points > 0)} ${signed(points)}`;

export const gameWon = (game: Game, code: string) => "winner" in game && game.winner === code;

function Name({ person, go, week }: { person: Person; go: Go; week: number }) {
  return (
    <td className="series__name">
      <GoLink go={go}>
        <b>{person.name}</b>
        <small className="series__hangul quiet" lang="ko">
          {person.hangul}
        </small>
      </GoLink>
      {person.mine && <MeDot />}
      <Cake on={birthdayIn(person.name, week)} />
    </td>
  );
}

function Role({ icon, label }: { icon: IconKey; label: string }) {
  return (
    <td className="series__role quiet">
      <RoleIcon role={icon} className="series__role-icon" />
      {label}
    </td>
  );
}

function Points({ points, counts, pog }: { points: number; counts: boolean; pog?: boolean }) {
  return (
    <span className="series__points num">
      {pog && <Tag>{WORDS.pog}</Tag>}
      <span className={cx(counts && "counted")}>{points}</span>
    </span>
  );
}

/** A game's head: its W or L for this side; with `details`, its length and VOD, or the live game's clock. */
function GameHead({ game, n, code, details }: { game: Game; n: number; code: string; details: boolean }) {
  if ("clock" in game)
    return (
      <th scope="col">
        {gameNo(n)}
        {details && <> <b className="num">{game.clock}</b></>}
      </th>
    );
  return (
    <th scope="col">
      {gameNo(n)} <b>{outcome(gameWon(game, code))}</b>
      {details && (
        <>
          {DOT}
          <span className="num">{game.length}</span>
          {DOT}
          <LinkGo out={game.vod}>{WORDS.vod}</LinkGo>
        </>
      )}
    </th>
  );
}

function PlayerRow({ p, week }: { p: PlayerLine; week: number }) {
  return (
    <tr>
      <Role icon={p.role} label={p.sub ? subRole(ROLE_NAME[p.role]) : ROLE_NAME[p.role]} />
      <Name person={p} go={cardGo(p.id, false)} week={week} />
      {p.games.map((game, i) =>
        game ? (
          <td key={i} className={cx(!game.counts && "series__dropped")}>
            <div className="series__game">
              <span className="series__champ">
                {game.champion}
                <small className="num">{game.kda}</small>
              </span>
              <Points points={game.points} counts={game.counts} pog={game.pog} />
            </div>
          </td>
        ) : (
          <td key={i} className="series__none">
            {NONE}
          </td>
        ),
      )}
      <td className="series__total num">{p.total}</td>
    </tr>
  );
}

function CoachRow({ coach, week }: { coach: CoachLine; week: number }) {
  return (
    <tr className="series__coach">
      <Role icon="coach" label={ROLE_NAME.coach} />
      <Name person={coach} go={cardGo(coach.id, true)} week={week} />
      {coach.games.map((game, i) => (
        <td key={i} className={cx(!game.counts && "series__dropped")}>
          <div className="series__game">
            <span className={game.lines.length > 0 ? "series__coach-lines" : "series__none"}>{game.lines.join(DOT) || NONE}</span>
            <Points points={game.points} counts={game.counts} />
          </div>
        </td>
      ))}
      <td className="series__total num">
        {coach.total}
        {coach.result !== undefined && <small>{resultLabel(coach.result)}</small>}
      </td>
    </tr>
  );
}

/**
 * One team's grid, headed by its code: a row per player in role order, then the coach; a column per
 * game, then Series. Only the grid with `details` heads each game with its length, VOD and clock.
 */
export function TeamGrid({ team, games, week, details = false }: { team: TeamSheet; games: Game[]; week: number; details?: boolean }) {
  return (
    <section className="series__team">
      <SectionHead>
        <TeamCode team={team.code} />
      </SectionHead>
      <table className={cx("series__grid", games.length > 2 && "series__grid--three")}>
        <colgroup>
          <col className="series__col-role" />
          <col className="series__col-name" />
          {games.map((_, i) => (
            <col key={i} />
          ))}
          <col className="series__col-total" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" aria-label={WORDS.role} />
            <th scope="col" aria-label={WORDS.name} />
            {games.map((game, i) => (
              <GameHead key={i} game={game} n={i + 1} code={team.code} details={details} />
            ))}
            <th scope="col" className="series__figure">
              {WORDS.pts}
            </th>
          </tr>
        </thead>
        <tbody>
          {team.players.map((p) => (
            <PlayerRow key={p.id} p={p} week={week} />
          ))}
          <CoachRow coach={team.coach} week={week} />
        </tbody>
      </table>
    </section>
  );
}

/** Before it starts: the team's roster in role order, the coach last. */
export function RosterList({ team, week }: { team: Roster; week: number }) {
  return (
    <section className="series__team">
      <SectionHead>
        <TeamCode team={team.code} />
      </SectionHead>
      <table className="series__roster">
        <colgroup>
          <col className="series__col-roster-role" />
          <col />
        </colgroup>
        <tbody>
          {team.players.map((p) => (
            <tr key={p.id}>
              <Role icon={p.role} label={ROLE_NAME[p.role]} />
              <Name person={p} go={cardGo(p.id, false)} week={week} />
            </tr>
          ))}
          <tr className="series__coach">
            <Role icon="coach" label={ROLE_NAME.coach} />
            <Name person={team.coach} go={cardGo(team.coach.id, true)} week={week} />
          </tr>
        </tbody>
      </table>
    </section>
  );
}
